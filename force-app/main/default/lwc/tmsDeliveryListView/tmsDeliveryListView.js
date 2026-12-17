import { LightningElement, track, wire } from 'lwc';
import viewAllDeliveryLines from "@salesforce/apex/TMS_DeliveryListView.viewAllDeliveryLines";
import getSecureBags from "@salesforce/apex/TMS_DeliveryListView.getSecureBags";
import bagBySecureBagId from "@salesforce/apex/TMS_DeliveryListView.bagBySecureBagId";
import acceptDeliveryRecords from "@salesforce/apex/TMS_DeliveryListView.acceptDeliveryRecords";
// new method imported by imran
import acceptDeliveryRecordsUpdated from "@salesforce/apex/TMS_DeliveryListView.acceptDeliveryRecordsUpdated";

import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { getBarcodeScanner } from 'lightning/mobileCapabilities';
import { refreshApex } from '@salesforce/apex';



const columns = [
    { label: 'Name', fieldName: 'Name', type: 'Lookup' },
    { label: 'Consignee Account', fieldName: 'Customer_Name__c', type: 'text' },
    { label: 'Shipping Note Number', fieldName: 'Shipping_Note_Number__c', type: 'text' }
];

export default class TmsDeliveryListView extends NavigationMixin(LightningElement) {

    deliveryRecord = [];
    @track columns = columns;
    @track selectedDelivery;
    @track isLoading = false;
    @track tempSelectedDeliveryRecords;

    @track isFirst = false;
    @track scanBag = false;
    @track allBags = false;
    bagRecords = [];

    alreadySelectedBagRecords = [];
    //isTesting = false;
    showNextButton = false;

    @track secureBagID = '';
    @track bagArray = [];
    @track currentSecureBags = [];

    @track selectedDeliveryIds=[];
    disableNext=true;
    connectedCallback() {

        //this.isLoading = true; 
        this.isFirst = true;
        this.scanBag = false;
        this.allBags = false;
        this.selectedDelivery = undefined;
        //this.showAllRelatedBagsData();
       //  this.refreshData();
        this.beginScanning();
        this.getAllRecord();


    }
getAllRecord()
{
    viewAllDeliveryLines().then(res=>{
        console.log('866666666666 res :'+JSON.stringify(res));
        this.deliveryRecord = res;
    }).catch(err=>{
        console.log(' ERRRRRRRRRR');
    });
}

    getSelectedName(event) {
        // console.log("109 Selected Record ", JSON.stringify(this.selectedDelivery));
        const selectedRows = event.detail.selectedRows;
        console.log('110 selectedRows :'+JSON.stringify(selectedRows));
        if(this.tempSelectedDeliveryRecords!=null)
        {            
            this.selectedDelivery = [...this.tempSelectedDeliveryRecords, ...selectedRows];
        }
        else
        {
            this.selectedDelivery = selectedRows;
        }        
        console.log("113 Selected Record "+JSON.stringify(this.selectedDelivery));
        if(this.selectedDelivery.length>0){
            this.disableNext=false;
        }
        else {
            this.disableNext=true;
        }
    }



    fileDetails(event) {
        this.isLoading = false;
        let bagsArray;
        console.log("119 this.selectedDelivery ====" + JSON.stringify(this.selectedDelivery));
        if (this.selectedDelivery === undefined || this.selectedDelivery == '') {

            this.showToast('Error ', ' Please Select at least one delivery', 'error');

            this.scanBag = false;
            this.allBags = false;
            this.isFirst = true;

        } else {
            this.tempSelectedDeliveryRecords = this.selectedDelivery;
            let tempRecord = [];
            let tempIdList =[];
            this.selectedDelivery.forEach((item, index) => {
                tempRecord.push(item);
                tempIdList.push(item.Id);
                console.log('13444 item.Id:'+item.Id);

              this.deliveryRecord = this.deliveryRecord.filter(
                    rec => rec.Id !== item.Id
                );
            });

            console.log("136 tempRecord : " + JSON.stringify(tempRecord));
            console.log("136 tempIdList : " +JSON.stringify(tempIdList));

            this.selectedDeliveryIds = tempIdList; // added by imran
            this.scanBag = true;
            this.allBags = true;
            this.isFirst = false;
            console.log('158 this.alreadySelectedBagRecords :'+JSON.stringify(this.alreadySelectedBagRecords));
            //this.isTesting = true;
                getSecureBags({
                    deliveryLinesList: tempRecord
                }).then(recordData => {
                    console.log("Secure Bag Data " + JSON.stringify(recordData));
                    // this.bagRecords = recordData;
                    bagsArray = recordData
                    console.log('167 bagsArray :'+JSON.stringify(bagsArray));

                    if(this.alreadySelectedBagRecords!=null && this.alreadySelectedBagRecords!='')
                    {
                        bagsArray.some(bag => {
                            const matchedBag = this.alreadySelectedBagRecords.find(
                                oldbag => oldbag.Name === bag.Name
                            );
                            if(matchedBag!=null)
                            {
                               bag.checkId = matchedBag.checkId;
                            }
                        });
                        this.bagRecords = bagsArray;
                    }
                    else
                    {
                        this.bagRecords = bagsArray;
                    }
                    
                    

                }).catch(erorr => {
                    console.log("Selectederorr ", erorr);
                    if (erorr) {
                        if (Array.isArray(erorr.body)) {
                            this.erorrmessage = erorr.body.map(e => e.message).join(', ');
                        } else if (typeof erorr.body.message === 'string') {
                            this.erorrmessage = erorr.body.message;
                        }
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Alert",
                                message: "Alert : " + this.erorrmessage + ".",
                                variant: "warning"
                            })
                        );
                    }

                }).finally(() => {
                    this.isLoading = false;
                    // this.selectedDelivery = [];
                });
                
            // updateDelivery({
            console.log("179 this.selectedDelivery ====" + JSON.stringify(this.selectedDelivery))
        }

    }

    beginScanning() {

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

disableFinalButton=true;
    bagScanning() {

        if (this.barcodeScanner.isAvailable()) {
            this.showGeneralMsg = false;
            this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => {
                this.secureBagID = result.value;
                if (this.secureBagID != null && this.secureBagID != '') {
                    this.isLoading = true;
                    this.isLoad = true;
                    this.fetchSecureBagByID(this.secureBagID);

                    let allChecked=true;
                    this.bagRecords.forEach(bag => {
                    if (!bag.checkId) 
                        {
                            allChecked=false;    
                        }
                    });
                    this.disableFinalButton = !allChecked;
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
                this.isFirst = false;

            });



        } else {
            this.showToast("Information", "Scanner not available or turned off.", "information");

            this.isLoading = false;
            this.scanBag = true;
            this.allBags = true;
            this.isFirst = false;
        }

    }

    fetchSecureBagByID(barcodeValue) {

        if (barcodeValue != null) {
            bagBySecureBagId({
                bagId: barcodeValue
            }).then(data => {
                console.log('result of bagBySecureBagId ' + JSON.stringify(data));
                this.allBags = true;
                let result;
                if (data.shipmentRecordMap) {
                    this.isLoading = false;
                    result = new Map(Object.entries(data.shipmentRecordMap));
                }

                this.currentSecureBags = result.get(barcodeValue);
                console.log('this.currentSecureBags ' + JSON.stringify(this.currentSecureBags));
                let checkFlagForBagAvailable = true;
                for (let i = 0; i < this.bagRecords.length; i++) {
                    console.log('this.bagRecords[i].Name ' + this.bagRecords[i].Name);
                    console.log('this.currentSecureBags.Name ' + this.currentSecureBags.Name);

                    if (this.bagRecords[i].Name == this.currentSecureBags.Name) {
                        checkFlagForBagAvailable = true;
                        this.bagRecords[i].checkId = true;
                        break;
                    } else {
                        checkFlagForBagAvailable = false;
                    }
                }
                this.alreadySelectedBagRecords = this.bagRecords;

                console.log('checkFlagForBagAvailable ' + checkFlagForBagAvailable);
                if (checkFlagForBagAvailable) {
                    console.log('Inside if of checkFlagForBagAvailable');
                    if (this.bagArray.length > 0) {
                        const tmpArray = this.bagArray.filter(value => value.Secure_Bag__r.Id === this.currentSecureBags.Secure_Bag__r.Id);
                        if (tmpArray.length > 0) {
                            this.showToast("Alert: ", "This Secure Bag is already scanned", "warning");
                            this.scanBag = true;
                            this.allBags = true;
                            this.barcodeScanner.endCapture();
                        } else {
                            console.log('Inside else if bag is scanned 1st time');
                            this.bagArray.push(this.currentSecureBags);
                            console.log('sdfjsdf this.bagArray ' + this.bagArray);
                            console.log('sdfjsdf this.bagArray.length ' + this.bagArray.length);

                            for (let i = 0; i < this.bagRecords.length; i++) {
                                console.log('this.bagRecords[i].Name ' + this.bagRecords[i].Name);
                                console.log('this.currentSecureBags.Name ' + this.currentSecureBags.Name);
                                if (this.bagRecords[i].Name == this.currentSecureBags.Name) {
                                    if (this.bagRecords[i].Name == this.currentSecureBags.Name) {
                                        this.bagRecords[i].checkId = true;
                                    } else {

                                    }
                                }
                            }
                            this.showNextButton = true;
                            this.showToast("Success", " Bag Scanned.", "success");
                            this.bagScanning();

                        }

                    } else {
                        console.log('Inside else');
                        this.bagArray.push(this.currentSecureBags);
                        console.log('this.bagArray ' + this.bagArray);
                        for (let i = 0; i < this.bagRecords.length; i++) {
                            console.log('in else this.bagRecords[i].Name ' + this.bagRecords[i].Name);
                            console.log('in else this.currentSecureBags.Name ' + this.currentSecureBags.Name);

                            if (this.bagRecords[i].Name == this.currentSecureBags.Name) {
                                this.bagRecords[i].checkId = true;
                            } else {
                                this.bagRecords[i].checkId = false;
                            }
                        }
                        this.showNextButton = true;
                        this.showToast("Success", " Bag Scanned.", "success");
                        this.bagScanning();

                    }
                } else {

                    this.showToast("warning", " This Bag is not associated to selected deliveries.", "warning");
                    this.barcodeScanner.endCapture();
                }

                this.bagRecords = [...this.bagRecords];

            }).catch(error => {
                this.showToast('Error ', ' Please Scan Valid Secure Bag only', 'error');
                this.isLoading = false;
                this.barcodeScanner.endCapture();
                this.scanBag = true;
                this.allBags = true;

            }).finally(() => {
                this.isLoading = false;

            });
        } else {
            this.showToast("Alert", "Something is wrong", "warning");

        }
    }


    showToast(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant,
        });
        this.dispatchEvent(evt);
    }

    handleBack(event) {
        this.isFirst = true;
        this.scanBag = false;
        this.allBags = false;
        //this.isTesting = false;

    }
    
    saveClick(event)
    {
       this.showToast('Success ', 'Save Successfully ', 'success'); 
    }
    handleClickUpdated(event)
    {
      this.isLoading = true;
      let allChecked=true;
        this.bagRecords.forEach(bag => {
        if (!bag.checkId) 
            {
                allChecked=false;    
            }
        });
        if(allChecked)
        {
            acceptDeliveryRecordsUpdated({delIds : this.selectedDeliveryIds}).then(res=>{
                this.isLoading = false;  
                if(res=='Success')
                {
                    this.showToast('Success ', 'Deliveries Accepted ', 'success');
                        this.isLoading = false;
                        eval("$A.get('e.force:refreshView').fire();");
                        this[NavigationMixin.Navigate]({
                            type: 'standard__objectPage',
                            attributes: {
                                objectApiName: 'Delivery__c',
                                actionName: 'list'
                            },
                            state: {
                                filterName: '00B5g00000WYOHcEAP'
                            },
                        });                
                }
                else{
                    this.showToast('error 381', JSON.stringify(res), 'error');
                    this.isLoading = false;      
                }
            }).catch(error=>{
                this.showToast('error 384', JSON.stringify(error), 'error');
                this.isLoading = false;  
            });
            this.isLoading = false;  
        }
        else
        {
            this.showToast('error ','Scan All bags and Continue', 'error');
            this.isLoading = false;  
        }


      this.isLoading = false;  
    }
    handleClick(event) {
        this.isLoading = true;
        const shippingNoteNumberMap = {};


        for (const item of this.bagRecords) {
            const shippingNote = item.Shipping_Note_Number__c;
            const name = item;

            if (shippingNote in shippingNoteNumberMap) {
                shippingNoteNumberMap[shippingNote].push(name);
            } else {
                shippingNoteNumberMap[shippingNote] = [name];
            }
        }


        let tmpShippingNoteNumber = [];
        for (let i = 0; i < this.bagRecords.length; i++) {
            if (this.bagRecords[i].checkId == true) {
                tmpShippingNoteNumber.push(this.bagRecords[i].Shipping_Note_Number__c);
            }

        }

        const arrays = tmpShippingNoteNumber;
        this.shippingNoteNumberRecords = [...new Set(arrays)];

        let proceedFlag = true;
        let shipingNoteNumberTodisplayError = [];
        let tmpParitalShippingNoteNumbers = [];
        for (let i = 0; i < this.shippingNoteNumberRecords.length; i++) {
            let tmpBagArray = shippingNoteNumberMap[this.shippingNoteNumberRecords[i]];
            let cntChecking = 0;
            for (let j = 0; j < tmpBagArray.length; j++) {
                if (tmpBagArray[j].checkId == true) {
                    cntChecking = cntChecking + 1;
                }
            }

            if (cntChecking == tmpBagArray.length) {
                proceedFlag = true;

            } else {
                proceedFlag = false;
            }
            if (!proceedFlag) {
                shipingNoteNumberTodisplayError.push(this.shippingNoteNumberRecords[i]);
            } else {
                tmpParitalShippingNoteNumbers.push(this.shippingNoteNumberRecords[i]);
            }

        }

        if (shipingNoteNumberTodisplayError.length == 0) {
            this.isLoading = true;
            this.allBags = false;
            this.scanBag = false;
            this.isFirst = false;

            console.log('this.shippingNoteNumberRecords ' + this.shippingNoteNumberRecords);
            acceptDeliveryRecords({
                snnListFormJS: this.shippingNoteNumberRecords
            }).then(result => {
                console.log('result after accept deliveries ' + JSON.stringify(result));
                this.showToast('Success ', 'Deliveries Accepted ', 'success');
                this.isLoading = false;

                eval("$A.get('e.force:refreshView').fire();");

                this[NavigationMixin.Navigate]({
                    type: 'standard__objectPage',
                    attributes: {
                        objectApiName: 'Delivery__c',
                        actionName: 'list'
                    },
                    state: {
                        filterName: '00B5g00000WYOHcEAP'
                    },
                });


            }).catch(error => {
                console.log('Error in accepting Deliveries ' + error);
                this.isLoading = false;
            });

        } else {
            this.isLoading = true;
            acceptDeliveryRecords({
                snnListFormJS: tmpParitalShippingNoteNumbers
            }).then(result => {
                console.log('OUTPUT : ' + result.length);
                if (result.length == 0) {

                    this.showToast("Error", "Please Scan all bags of shipping note number " + shipingNoteNumberTodisplayError + " Remaining are accepted.", "error");
                    this.allBags = true;
                    this.scanBag = true;
                    this.isFirst = false;
                    //this.isTesting = true;
                    this.isLoading = false;

                } else {
                    
                    this.showToast('Success ', 'Deliveries Accepted ', 'success');
                    this.showToast("Error", "Please Scan all bags of shipping note number " + shipingNoteNumberTodisplayError + " Remaining are accepted.", "error");
                    this.isLoading = false;

                    eval("$A.get('e.force:refreshView').fire();");

                    this[NavigationMixin.Navigate]({
                        type: 'standard__objectPage',
                        attributes: {
                            objectApiName: 'Delivery__c',
                            actionName: 'list'
                        },
                        state: {
                            filterName: '00B5g00000WYOHcEAP'
                        },
                    });                    
                }
            }).catch(error => {
                console.log('Error in accepting Deliveries ' + error);
                this.isLoading = false;
            }).finally({

            });

        }

    }

    handleRefresh(event) {
       console.log('572 handleRefresh') ;
       console.log('572 deliveryRecord :'+JSON.stringify(this.deliveryRecord)) ;
       console.log('572 selectedDelivery :'+JSON.stringify(this.selectedDelivery)) ;
       viewAllDeliveryLines().then(res=>{
                this.deliveryRecord = res;
                this.selectedDelivery.forEach((item, index) => {
                    console.log('559 item.Id :'+item.Id);
              this.deliveryRecord = this.deliveryRecord.filter(
                    rec => rec.Id !== item.Id
                );
            });
       }).catch(err=>{
       }); 
    }
}