import { LightningElement, api, track } from 'lwc';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import {getBarcodeScanner} from 'lightning/mobileCapabilities';
import allSecureBagGet from "@salesforce/apex/TmsAcceptDeliveryController.allSecureBagGet";
import secureBagById from '@salesforce/apex/TmsAcceptDeliveryController.secureBagById';
import deliveryUpdate from '@salesforce/apex/TmsAcceptDeliveryController.deliveryUpdate';

export default class TmsAcceptDelivery extends LightningElement {
    @api recordId;
    @api prop1;
    @track isLoading = false;
    @track isLoad = false;
    @track scanBag = false;
    @track allBags = false;
    @track bagRecords = [];
    @track sbID = '';
    @track bagArray = [];
    @track currentSecureBags = [];
    @track shippingNoteNumber = [];

    @track temp = false;

    connectedCallback() {

        this.scanBag = true;   
        this.allBags = true;

        this.showDataSecureBags();
        this.beginScanning();

        //this.temp = true;
        
    }

    showDataSecureBags() {
        allSecureBagGet({
            deliveryId: this.recordId
        }).then(result => {
            if (result && result.length > 0) {
                this.bagRecords = result;
            }
            this.isLoading = false;

        }).catch(error => {
            if (error) {
                this.showToast('Error :','Data not present','error');
            }

            this.isLoading = false;
        }).finally(() => {
            this.isLoading = false;

        });

    }

    showToast(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant,
        });
        this.dispatchEvent(evt);
    }

    beginScanning(){
        this.barcodeScanner = getBarcodeScanner();
        this.scanningOptions = {
            barcodeTypes: [
                this.barcodeScanner.barcodeTypes.CODE_128,
                this.barcodeScanner.barcodeTypes.CODE_39,
                this.barcodeScanner.barcodeTypes.CODE_93,
                this.barcodeScanner.barcodeTypes.DATA_MATRIX,
                this.barcodeScanner.barcodeTypes.EAN_13,
                this.barcodeScanner.barcodeTypes.EAN_8,
                this.barcodeScanner.barcodeTypes.ITF
            ]
        }

    }

    bagScanning() {
      
        if (this.barcodeScanner.isAvailable()) {
            this.showGeneralMsg = false;
            this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => {
                this.sbID = result.value;
                if (this.sbID != null && this.sbID != '') {
                    this.isLoading = true;
                    this.isLoad = true;
                    this.fetchSBById(this.sbID);
                }

            }).catch((error) => {
                if (error) {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Information",
                            message: "Failed to scan barcode, try again.",
                            variant: "warning"
                        })
                    );
                }
                this.barcodeScanner.endCapture();
                this.isLoading = false;
                this.scanBag = true;
                this.allBags = true;

            });

        } else {
            this.showToast("Information","Scanner not available or turned off.","information");
            this.isLoading = false;
            this.scanBag = false;
            this.allBags = true;
        }
        
    }

    fetchSBById(barcodeValue){

        if (barcodeValue != null) {
            secureBagById({
                bagId: barcodeValue
            }).then(data => {
                this.allBags = true;
                let result;
                if (data.shipmentRecordMap) {
                    this.isLoading = false;
                    this.isLoad = false;
                    result = data.shipmentRecordMap;
                }
                this.currentSecureBags = result;
                
                const innerObject = this.currentSecureBags[barcodeValue];
                const name = innerObject ? innerObject.Name : undefined;
                const sbId = innerObject ? innerObject.Secure_Bag__r.Id : undefined;

                let checkFlagForBagAvailable = true;
                for (let i = 0; i < this.bagRecords.length; i++) {
                    if (this.bagRecords[i].Name === name) {
                        checkFlagForBagAvailable = true;
                        break;
                    } else {
                        checkFlagForBagAvailable = false;
                    }
                }
                if (checkFlagForBagAvailable) {
                    if (this.bagArray.length > 0) {
                        const tmpArray = this.bagArray.filter(value => {const innerObject = value[Object.keys(value)[0]];
                        return innerObject.Secure_Bag__r.Id === sbId;});

                        if (tmpArray.length > 0) {
                            this.showToast("Alert: ","Secure Bag is already scanned","warning");
                            this.scanBag = true;
                            this.allBags = true;
                            this.barcodeScanner.endCapture();

                           
                        } else {
                            this.bagArray.push(this.currentSecureBags);
                            for (let i = 0; i < this.bagRecords.length; i++) {
                                if (this.bagRecords[i].Name === name) {
                                    
                                    this.bagRecords[i].checkId = true;
                                    
                                }
                            }
                            this.showToast("Success"," Scanning complete.","success");
                            this.bagScanning();
                            
                        }

                    } else {
                        this.bagArray.push(this.currentSecureBags);
                        
                        for (let i = 0; i < this.bagRecords.length; i++) {
                            if (this.bagRecords[i].Name === name) {
                                this.bagRecords[i].checkId = true;
                            } else {
                                this.bagRecords[i].checkId = false;
                            }
                        }
                        this.showToast("Success"," Scanning complete.","success");
                        this.bagScanning();

                    }
                } else {

                    this.showToast("warning"," This bag is not associated with delivery","warning");
                    this.barcodeScanner.endCapture();

                }

                this.scanBag = true;

            }).catch(error => {
                this.showToast('Error ',' Please Scan Valid Secure Bag Properly','error');
                this.isLoading = false;
                this.isLoad = false;
                this.scanBag = true;
                this.allBags = true;
            }).finally(() => {
                this.isLoading = false;

            });
        } else {

            this.showToast("Alert","Something is wrong","warning");

        }

    }

    handleRefresh(){
        window.location.reload();

    }

    handleClick(event){
        this.isLoading =true;
        let checkCount = 0;
        for(let i=0;i<this.bagRecords.length;i++){
            if (this.bagRecords[i].checkId == true) {
                checkCount += 1;
            }
        }
        
        let shipingNoteNumberTodisplayError =[];
        let proceedFlag = true;
        for (let i = 0; i < this.bagRecords.length; i++) {
            if (checkCount == this.bagRecords.length) {
                proceedFlag = true;
            } else {
                proceedFlag = false;
            }
            if (!proceedFlag) {
                shipingNoteNumberTodisplayError.push(this.bagRecords[i].Shipping_Note_Number__c);
            }
        }

        const arrays = shipingNoteNumberTodisplayError;
        this.shippingNoteNumber = [...new Set(arrays)];

        if (this.shippingNoteNumber.length == 0) {
        
            this.allBags = false;
            this.scanBag = false;
            deliveryUpdate({
                recId : this.recordId
            }).then(result => {
                this.isLoading =false;
                this.showToast("Success ","Delivery Accepted Successfully...","success");
                window.location.reload();
            }).catch(error =>{
                this.isLoading = false;
                this.showToast('Error ','Unable to update delivery.','error');
            })
            //this.temp=true;
        } else {
            this.showToast("Error","Please scan all the secure bags in shipment","error");
            this.isLoading = false;
        }

    }


    /*
    handleChange(event){
        this.secureBagID = event.target.value;
        console.log('this.secureBagID :'+this.secureBagID);
        if (this.secureBagID != null && this.secureBagID != '') {
            this.fetchSBById(this.secureBagID);
        }
    }*/


}