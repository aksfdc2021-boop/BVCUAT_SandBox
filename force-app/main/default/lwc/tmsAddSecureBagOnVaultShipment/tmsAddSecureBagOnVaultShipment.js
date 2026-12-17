import { LightningElement,track,api } from 'lwc';
import { NavigationMixin } from 'lightning/navigation'; 
import { CloseActionScreenEvent } from 'lightning/actions';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { getBarcodeScanner } from 'lightning/mobileCapabilities'; 
import shipmentRecordGet from "@salesforce/apex/TMS_AddSecureBagOnValutShipment.shipmentRecordGet"; 
import createSecureBagRecords from "@salesforce/apex/TMS_AddSecureBagOnValutShipment.createSecureBagRecords";
import SHIPMENT from '@salesforce/schema/Vault_Shipmet__c'; 


export default class TmsAddSecureBagOnVaultShipment extends NavigationMixin(LightningElement) {
    @track isMobile = false;
    @api recordId;
    @track isLoad=true;
    @track isShipmentPage = true;
    @track shipmentRecord;
    @track isShipmentFound=false;
    @track shipmentRecordId;
    @track isBagPage = false;
    @track scanButton = false;
    @track numberofbags = 0;
    @track secureBagsID;
    @track isBagIdManual;
    @track bagManual;
    @track isShippingNumberManual;
    get acceptedFormats() {
    return ['.png','.jpg','.jpeg'];
    }

connectedCallback() {
    this.isMobile = window.innerWidth <= 768;
         setTimeout(() => {
           console.log('this.recordId =>'+this.recordId);
            this.isLoad=false;                       
            this.checkshipmentRecord(this.recordId); 
            if(this.isMobile)
            {
                this.beginScanning();
            }        
        }, 5);
        console.log('43 isBagIdManual :'+this.isBagIdManual);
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
                this.barcodeScanner.barcodeTypes.ITF,
                this.barcodeScanner.barcodeTypes.PDF_417,
                this.barcodeScanner.barcodeTypes.QR,
                this.barcodeScanner.barcodeTypes.UPC_A,
                this.barcodeScanner.barcodeTypes.UPC_E 
            ]
        }
         this.showMainWindowMobile();               
    }

    checkshipmentRecord( dataRecordId ) { 
        shipmentRecordGet({ 
            shipmentRecordId: dataRecordId  
        }).then(result => {
            if (result) {
                this.isShipmentFound = true;
               // this.shipmentCreationflage = false;
                this.shipmentRecord = result;
                this.shipmentRecordId = result.Id;
                this.numberofbags = this.shipmentRecord.Number_of_Packages__c;
                this.barCodeData =  result.Name;
            } else { 
                this.isShipmentFound = false;
            }

        }).catch(error => {
            
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Please scan a valid shipping note number.",
                    variant: "information"
                })
            );             
            this.isShippingNumberManual = true;
            this.shippingNoteNumberManual = ''; 
        });
    }
showMainWindowMobile()
{
    this.isShipmentPage=true;

}

    addSecureBags(event) {
		this.isShipmentPage = false;
        this.isBagPage = true; 
        console.log('100 this.isMobile :'+this.isMobile);
        if(this.isMobile)
        {
            if (this.shipmentRecord != null) {            
                if (this.barcodeScanner.isAvailable()) {                
                    //this.barcodeScanner.resumeCapture().then((scannedBarcode) => {
                    this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => {
                        this.secureBagsID = scannedBarcode.value;                    
                        if (this.secureBagsID != '') {
                            this.tagbagWithShipment(this.secureBagsID, this.shipmentRecord.Id); 
                            
                        }
                    }).catch((error) => {
                        
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Information",
                                message: "Scanner not available or turned off.", 
                                variant: "information"
                            })
                        );
                        this.barcodeScanner.endCapture();                    
                        this.bagManual = '';
                            
                    }).finally(() => { 
                        this.barcodeScanner.endCapture();
                    });
                } 
            } 
        }
        else
        {
            this.isBagIdManual = !(this.isMobile);
            this.isShippingNumberManual = !(this.isMobile); 
        }
       
    }
    handleSecureBagsManualChange(event) {
        console.log('131 inside handleSecureBagsManualChange');
        this.bagManual = event.target.value; 
        let pid = this.pickupid;
        console.log('134 bagManual :'+this.bagManual);
        if(this.bagManual != '' && this.bagManual != null) { 
            this.secureBagsID = this.bagManual;
            this.tagbagWithShipment(this.bagManual, this.shipmentRecord.Id);
            
        } 
    }
    handleNumberofPackagesChange(event) { 
    console.log('142 handleNumberofPackagesChange');
       SHIPMENT.Number_of_Packages__c = event.target.value;
        this.numberofbags = event.target.value; 
    }

   tagbagWithShipment(bagId, shipmentRecordID) {
    console.log('148 tagbagWithShipment', bagId, 'shipmentRecordID:', shipmentRecordID);

    createSecureBagRecords({
        bagId: bagId,
        shipmentID: shipmentRecordID
    }).then(result => {
        console.log('Result:', result);

        if (result == 'success') {
            this.numberofbags--;
            if (this.numberofbags <= 0) {
                this.isBagPage = false;
                this.isBagIdManual = false;
                this.numberofbags = 0;
                this.completeButton = false;
                this.scanButton = true;
            } else {
                this.isBagPage = true;
                this.scanButton = false;
                this.completeButton = true;
            }

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Secure Bag Added!',
                    variant: 'success',
                })
            );
        } else {

            this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Error',
                        message: result,
                        variant: 'error'
                    })
                );

        }
    }).catch(error => {
    console.error('Error Object:', JSON.stringify(error));    
    this.dispatchEvent(
        new ShowToastEvent({
            title: 'Error',
            message: SON.stringify(error),
            variant: 'error'
        })
    );
        this.isBagIdManual = true;
        this.bagManual = '';
    });
}

    
endProcess(event)
{
    this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.recordId,
                objectApiName: 'Vault_Shipmet__c', // Replace with your object
                actionName: 'view' // 'view', 'edit', or 'clone'
            }
        });
}

}