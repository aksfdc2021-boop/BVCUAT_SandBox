/**
 * @description       : 
 * @author            : ChangeMeIn@UserSettingsUnder.SFDoc 
 * @group             : 
 * @last modified on  : 12-08-2021
 * @last modified by  : ChangeMeIn@UserSettingsUnder.SFDoc
 * Modifications Log 
 * Ver   Date         Author                               Modification
 * 1.0   07-16-2021   ChangeMeIn@UserSettingsUnder.SFDoc   Initial Version
**/
import { LightningElement, api, track,wire } from 'lwc';  
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { getBarcodeScanner } from 'lightning/mobileCapabilities'; 
import { getObjectInfo } from "lightning/uiObjectInfoApi";
import SHIPMENT from '@salesforce/schema/Shipment__c'; 
import shipmentRecordGet from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.shipmentRecordGet";
import createShipmentRecord from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.createShipmentRecord"; 
import createSecureBagRecords from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.createSecureBagRecords";
import createTrackingRecord from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.createTrackingRecord";

import SaveInvoice from "@salesforce/apex/Add_Shipment.SaveInvoice";
import fetchAllCustomerDoc from "@salesforce/apex/Add_Shipment.fetchAllCustomerDoc";

import { NavigationMixin } from 'lightning/navigation';
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';

export default class Tms_Scanning_BarCodeWithoutSipment_M extends NavigationMixin(LightningElement) {
    @track tnw=0.0;
    @track uwt='Gram';
    @track ivalue=0.0;
    @track rfNo='';
    @track dt='Invoice';
    @track ciso='INR';
    @track Cus_Docs;    
    @track step1 = false; 
    @track invoiceWindow = false; 
    @track invoiceEditWindow = false;
    @track editShipment = false;
    @track viewShipment = false;
    @track SBWindow = false;

    @track totIV=0;
    @track totNW=0;
    @track CDOC;
    @track cd_editId;
   


    @api pickupid;
    @track barCodeData = ''; 
    @track barcodeScanner;
    @track scanningOptions;
    @track isShipmentFound ;
    @track secureBags=[];
    @track currentSecureBags = '';
    @track shipmentRecord;
    @track shipmentRecordId='';
    @track secureBagRecord;
    @track shipmentCreationflage = true;
    @track numberofbags = 0;
    @track scanButton = false;
    @track secureBagsID = ''; 
    @track sploadShippingNotePhoto = 0;
    @track sploadInvoicePhoto = 0;
    @track sploadSecureBagPhoto = 0;
    @track isShippingNumberManual = false;

    @track shippingNoteNumberManual = ''; 
    @track isShipmentPage = true;

    @track isBagPage = false;
    @track bagManual = '';
    @track isBagIdManual = false;
    @track updatesecurebag = [];
    @track recordTypeId;
    @track SBID;
		@track tnw = 0;
    
/*
    onchangetnw(event) {
        if (this.tnw === 0.000) {
            this.tnw = null; // Set the value to null to clear it
        }
    }
*/
    
    get acceptedFormats() {
        return ['.pdf', '.png','.jpg','.jpeg','.mp4','.docs','.xlxs'];
    }

    
    
    connectedCallback() {
        
         if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => { 
                SHIPMENT_TRACKING.Geocode__Latitude__s = position.coords.latitude;
                SHIPMENT_TRACKING.Geocode__Longitude__s = position.coords.longitude; 
            });
        }

        this.beginScanning();
    }

addInvoice(event)
{
    this.step1 = false;
    this.invoiceWindow=true;
    this.viewShipment=false;

}
createShip(event)
{
   this.step1 = false; 
           this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.pickupid,
                objectApiName: 'Pickup__c', 
                actionName: 'view'
            },
        });
}
addSB(event)
{
    console.log('Inside SBWindow');
    console.log('pickupid :'+this.pickupid);
    console.log('shipmentRecordId :'+this.shipmentRecordId);
    this.step1 = false;
    this.isShipmentPage = false;
    this.invoiceEditWindow = false;
    this.invoiceWindow = false;
    this.SBWindow=true;
    console.log('Inside SBWindow this.SBWindow :'+this.SBWindow);
}
@track bt100=true;
handleDataFromLWC(event)
{
    var val1 = event.detail.data;
    console.log('GOT Value from Child CMP :'+val1);
    this.bt100 = val1;
    this.step1 = false;
}
rollBack(event)
{
    console.log('Inside rollBack');
    this.step1=true;
    this.invoiceWindow=false;
    this.isShipmentPage = false;
    this.invoiceEditWindow = false;
    this.invoiceWindow = false;
    this.SBWindow=false; 
}
onchangetnw(event){ this.tnw = event.target.value;}
onchangeuwt(event){ this.uwt = event.target.value;}
onchangeivalue(event){ this.ivalue = event.target.value;}
onchangeciso(event){ this.ciso = event.target.value;}
onchangerfNo(event){ this.rfNo = event.target.value;}
onchangedt(event){ this.dt = event.target.value;}

CloseInvoice(event)
{
    this.step1 = true;
    this.invoiceWindow=false;  
}

saveInvoice(event)
{
    console.log('STARTED 1');
        console.log('saveInvoice :'+this.saveInvoice);
        console.log('tnw :'+this.tnw);
        console.log('uwt :'+this.uwt);
        console.log('ivalue :'+this.ivalue);
        console.log('rfNo :'+this.rfNo);
        console.log('dt :'+this.dt);
        console.log('ciso :'+this.ciso);    
    if(this.tnw !=0 && this.ivalue!=0)
    {
        SaveInvoice({
            recId : this.shipmentRecordId,
            T_NWT : this.tnw,
            IN_Val : this.ivalue,
            RefNumber : this.rfNo,
            UG : this.uwt,
            DT : this.dt
        }).then(result => {
            if (result) {
                this.CDOC = result;
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Success",
                        message: "Document Created Successfully.",
                        variant: "success"
                    })
                );    

                this.step1 = true;
                this.invoiceWindow=false;
                this.tnw=0.0;
                this.uwt='Gram';
                this.ivalue=0.0;
                this.rfNo='';
                this.dt='Invoice';
                this.ciso='INR';
                this.fetchCustomerDocs(event);

            } else { 
                this.step1 = false;
                this.invoiceWindow=true;
            }

        }).catch(error => {
            
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Please scan a valid shipping note number.",
                    variant: "information"
                })
            );           
        });

    }

}
handleUploadFinished(event)
{
        const uploadedFiles = event.detail.files;
        alert('No. of files uploaded : ' + uploadedFiles.length);
}
handleSelect(event)
{
        console.log('inside handleSelect');
        console.log('11 :'+event.target.dataset.id);
        console.log('22 :'+event.target.id);
        var Idd = event.target.dataset.id;
       //  let Idd = event.target.id;
        this.cd_editId = Idd;
        console.log('inv id :'+Idd);
        // component.set("v.inv_Id",Idd);
        this.invoiceEditWindow=true;
        this.invoiceWindow=false;
        this.step1 = false;
}
handleSubmit2(event)
{
    console.log('EDIT SHIPMENT STARTS');
                this.editShipment = true;
                this.viewShipment = false;   
    console.log('EDIT SHIPMENT ENDS');
}
closeShipment(event)
{
    console.log('inside close shipment');
                this.editShipment = false;
                this.viewShipment = false;
                this.step1 = true;
                this.invoiceWindow=false;  
}
BackToShipView(event)
{
                this.editShipment = false;
                this.viewShipment = true;
                this.step1 = false;   
}
handleSubmit1(event)
{
    console.log('INSIDE Submit 1');
    /*
    this.step1 = true;
    this.editShipment = false;
    */
    console.log('Opening a main Window');
                   this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Success",
                        message: "Shipment Updated Successfully.",
                        variant: "success"
                    })
                ); 
                this.step1 = true;
                this.editShipment = false;
                this.viewShipment = false; 
                

                /*
                 this.invoiceEditWindow=false;
                 this.step1=true;
                 this.fetchCustomerDocs(event);
                 */
}

handleSubmit(event)
{
                   this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Success",
                        message: "Document Created Successfully.",
                        variant: "success"
                    })
                ); 
                 this.invoiceEditWindow=false;
                 this.step1=true;
                 this.fetchCustomerDocs(event);
}
handleSuccess(event)
{
                   this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Success",
                        message: "Document Created Successfully.",
                        variant: "success"
                    })
                ); 
                this.invoiceEditWindow=false;
                this.step1=true;
                this.fetchCustomerDocs(event);
}
fetchCustomerDocs(event)
{ 
    console.log('Inside fetchCustomerDocs');
        fetchAllCustomerDoc({
            recId : this.shipmentRecordId
        }).then(result => {
            if (result) {   
                console.log('Got All Documents');
                if(result!=null)
                {
                    this.totIV=0;
                    this.totNW=0;
                    this.Cus_Docs = result;
                    var alldoc = result;
                    for(let x=0;x<alldoc.length;x++)
                    {
                        console.log('Invoice_Value__c :'+alldoc[x].Invoice_Value__c);
                        console.log('Total_Net_Weight__c :'+alldoc[x].Total_Net_Weight__c);
                        this.totIV = this.totIV + alldoc[x].Invoice_Value__c;
                        this.totNW = this.totNW + alldoc[x].Total_Net_Weight__c;
                    }
                    console.log('Total_Net_Weight__c :'+this.totNW);
                    console.log('Invoice_Value__c :'+this.totIV);
                }
            } else { 

            }

        }).catch(error => {
            
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Error Finding the Customer Documents.",
                    variant: "information"
                })
            );           
        });
}

    handleDestinationPincodeChange(event) {
        SHIPMENT.Destination_Pincode__c = event.target.value;
        
    }

    handleConsigneeNameCategoryChange(event){
        SHIPMENT.Consignee_Name_TMS__c = event.target.value;
    }

    handleDestinationAddressCategoryChange(event){
        SHIPMENT.Destination_Address_Name__c = event.target.value;
    }

    handleCustomerProductCategoryChange(event){
        SHIPMENT.Customer_Product_Category__c = event.target.value;

    }

    handleProductDescriptionChange(event) {
        SHIPMENT.Product_Description__c = event.target.value;
        
    }
    
    handleNumberofPackagesChange(event) { 
        SHIPMENT.Number_of_Packages__c = event.target.value;
        this.numberofbags = event.target.value;

    }

    checkshipmentRecord(codeDatab, pickupId) {
        console.log('inside checkshipmentRecord');
        shipmentRecordGet({ 
            shippingNoteNumber: codeDatab,
            pickupID: pickupId
            
        }).then(result => {
            console.log('got Res');
            if (result) {
                console.log('result112 :'+result.Id);
                this.isShipmentFound = true;
                this.shipmentCreationflage = false;
                this.shipmentRecord = result;
                this.shipmentRecordId = result.Id;
               //  this.numberofbags = this.shipmentRecord.Number_of_Packages__c;
               this.numberofbags = 0;

            } else { 
                this.isShipmentFound = false;
                this.shipmentRecordId = '';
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

    tagbagWithShipment(bagId, shipmentRecordID) {
        
        createSecureBagRecords({
            bagId: bagId,
            shipmentID: shipmentRecordID
        }).then(result => {
            //Added By Imran
            console.log('11.Inside createSecureBagRecords Res :'+result.Id);
            this.SBID = result.Id;  // this value declared at the top
            // Added By Imran upto here
            this.isBagIdManual = false;
            
            this.processScannedBarcode(result);
            this.numberofbags--;
            if (this.numberofbags <= 0) {
                 
                this.numberofbags = 0; 
                this.completeButton= false;
                this.scanButton = true;
            } else {
                this.scanButton = false;
                this.completeButton = true;
            }
            
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Secure Added!',
                    variant: 'success',
                }),
            );
            
            
        }).catch(erorr => { 
            let errormessage ='';
            if (erorr) {
                    errormessage = 'Unknown error';
                if (Array.isArray(erorr.body)) {
                    errormessage = erorr.body.map(e => e.message).join(', ');
                } else if (typeof erorr.body.message === 'string') {
                    errormessage = erorr.body.message;
                }

                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Information ",
                        message: "Please scan a valid secure bag, or "+ errormessage,
                        variant: "information"
                    })
                );
                this.isBagIdManual = true;
                this.bagManual = ''; 
            } 
        }); 
    } 
    
    beginScanning() {

        let pid = this.pickupid;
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
        
        if (this.barcodeScanner.isAvailable()) {
            
            this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => { 
                this.barCodeData = result.value;
                this.checkshipmentRecord(this.barCodeData, pid); 

            }).catch((error) => {
                this.barcodeScanner.endCapture(); 
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Information",
                        message: "Failed to scan barcode, try again.",
                        variant: "warning"
                    })
                ); 
                
                this.isShippingNumberManual = true;
                this.shippingNoteNumberManual = '';
               

            }).finally(() => { 
                this.barcodeScanner.endCapture(); 
            }); 

        } else {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Scanner not available or turned off.",
                    variant: "information"
                })
            );

            this.isShippingNumberManual = true;
            this.shippingNoteNumberManual = '';

        }  
    }

    handleShippingNoteNumberManualChange(event) {

        this.shippingNoteNumberManual = event.target.value; 
        let pid = this.pickupid;
       
        if(this.shippingNoteNumberManual != '' && this.shippingNoteNumberManual != null) { 
            this.barCodeData = this.shippingNoteNumberManual;
            this.checkshipmentRecord(this.shippingNoteNumberManual,this.pickupid);
        }
    }

    handleSecureBagsManualChange(event) {

        this.bagManual = event.target.value; 
        console.log('11.this.bagManual :'+this.bagManual);
        let pid = this.pickupid;
        
        if(this.bagManual != '' && this.bagManual != null) { 
            this.secureBagsID = this.bagManual;
            this.tagbagWithShipment(this.bagManual, this.shipmentRecord.Id);
            console.log('11.this.secureBagsID :'+this.secureBagsID);
            
        } 
    }
    

    addSecureBags(event) {

        this.isShipmentPage = false;
       // this.isBagPage = true;
        
        let pid = this.pickupid; 
        if (this.shipmentCreationflage) {

            this.shipmentCreationflage = false;
            
            createShipmentRecord({
                shipmentRecord: SHIPMENT,
                pickupId: pid,
                sNoteNumber: this.barCodeData

            }).then(result => { 
                
                this.shipmentRecord = result; 
                this.isShipmentFound = true;
                this.shipmentRecordId = result.Id;
                this.isBagPage = false;                 
                this.editShipment = false;
                this.viewShipment = true;


                if (this.shipmentRecord != null) {
                    this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Success",
                        message: "Shipment Created Successfully.",
                        variant: "success"
                    })
                ); 
                    /*
                    if (this.barcodeScanner.isAvailable()) {
                        
                        //this.barcodeScanner.resumeCapture().then((scannedBarcode) => {
                this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => {

                            this.secureBagsID = scannedBarcode.value; 
                            if (this.secureBagsID != '' ) { 
                                this.tagbagWithShipment(this.secureBagsID, this.shipmentRecord.Id); 
                            }
                            
                        }).catch((error) => { 
                            this.barcodeScanner.endCapture();
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Information",
                                    message: "Failed to scan barcode, try again.",
                                    variant: "warning"
                                })
                            );
                            
                            this.isBagIdManual = true;
                            this.bagManual = '';
                            
                            
                        }).finally(() => { 
                            this.barcodeScanner.endCapture();
                            
                        });

                    } else {
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Information",
                                message: "Scanner not available or turned off.",
                                variant: "information"
                            })
                        );
                        this.isBagIdManual = true;
                        this.bagManual = ''
                    }
                    */
                }
                else
                {
                    this.isShipmentPage = true;
                    this.dispatchEvent(
                    new ShowToastEvent({
                        title: "error",
                        message: "Shipping Not Number Not Available.",
                        variant: "error"
                    })
                ); 

                }
                
            }).catch(error => {
                let errormessage ='';
                if (error) {
                     errormessage = 'Unknown error';
                    if (Array.isArray(error.body)) {
                        errormessage = error.body.map(e => e.message).join(', ');
                    } else if (typeof error.body.message === 'string') {
                        errormessage = error.body.message;
                    }

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Information",
                            message: "Shipping note number not found, or "+ errormessage,
                            variant: "information"
                        })
                    );

                    this.shipmentCreationflage = false;
                   // this.isShipmentPage = true; 
                    this.isShippingNumberManual = true;
                    this.isBagPage = false; 
                } 
                
            });  

        } else {
            
            if (this.shipmentRecord != null) {
                
                if (this.barcodeScanner.isAvailable()) {
                    
                    //this.barcodeScanner.resumeCapture().then((scannedBarcode) => {
                this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => {


                        this.secureBagsID = scannedBarcode.value;
                        
                        if (this.secureBagsID != '') {
                            this.tagbagWithShipment(this.secureBagsID, this.shipmentRecord.Id);  
                        }
                        
                    }).catch((erorr) => {
                        this.barcodeScanner.endCapture();
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Information",
                                message: "Failed to scan barcode, try again.",
                                
                                variant: "information"
                            })
                        ); 
                        this.isBagIdManual = true;
                        this.bagManual = '';
                            
                    }).finally(() => { 
                        this.barcodeScanner.endCapture();
                    });
                } 
            }
        } 
        
       // this.beginScanning();
    }
    
    fileuploaddone(event) {
        
        const uploadedFiles = event.detail.files;
        let uploadedFileNames = '';

        for(let i = 0; i < uploadedFiles.length; i++) {
            uploadedFileNames += uploadedFiles[i].name + ', ';
        }

        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: uploadedFiles.length + ' Files uploaded Successfully: ' + uploadedFileNames,
                variant: 'success',
            }),
        );
    }
    
    processScannedBarcode(barcode) {
         this.secureBags.push(barcode); 
    }
    
    shippingNotePhotoUploadFinished(event) {
        this.fileuploaddone(event);
        this.sploadShippingNotePhoto++;

    }

    uploadInvoicePhotoUploadFinished(event) {
        this.fileuploaddone(event);
        this.sploadInvoicePhoto++;

    }
    
    uploadSecureBagPhotoUploadFinished(event) {
        this.fileuploaddone(event);
        this.sploadSecureBagPhoto++;

    }
		
    
    endProcess(event) { 

        if (this.shipmentRecord != null) {
            
            createTrackingRecord({
                shipmentTrackingRecord: SHIPMENT_TRACKING,
                shipmentId : this.shipmentRecord.Id,
                secureBaglist: this.secureBags

            }).then(result => {
               
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "success ",
                        message: "Process Ending..",
                        variant: "success"
                    })
                );
                
            }).catch(error => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "warning",
                        message: "warning :- Tracking record not created. ",
                        variant: "warning"
                    })
                ); 
            });
        }
        
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.pickupid,
                objectApiName: 'Pickup__c', 
                actionName: 'view'
            },
        });
        
        this.barCodeData = '';  
        this.secureBags=[];
        this.currentSecureBags = '';
        this.shipmentRecord;
        this.secureBagRecord;
        this.shipmentCreationflage = true;
        this.numberofbags = 0;
        this.scanButton = false;
        this.secureBagsID = ''; 
        this.sploadShippingNotePhoto = 0;
        this.sploadInvoicePhoto = 0;
        this.sploadSecureBagPhoto = 0;
        this.shippingNoteNumberManual = ''; 
       // this.isShipmentPage = true; 
        this.isBagPage = false;
        this.bagManual = '';
        this.isBagIdManual = false; 
        SHIPMENT.Destination_Pincode__c = null;
        SHIPMENT.Consignee_Name_TMS__c = null;
        SHIPMENT.Destination_Address_Name__c = null;
        SHIPMENT.Customer_Product_Category__c = null;
        SHIPMENT.Product_Description__c = null;
        SHIPMENT.Number_of_Packages__c = null;
        eval("$A.get('e.force:refreshView').fire();");
    } 

}