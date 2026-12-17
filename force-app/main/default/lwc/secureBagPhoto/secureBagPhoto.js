/**
 * @description       : 
 * @author            : Imran
 * @group             : 
 * @last modified on  : 07-08-2023
 * @last modified by  : Imran
 * Modifications Log 
 * Ver   Date         Author                               Modification
 * 1.0   07-08-2023   Imran   Initial Version
**/
import { LightningElement, api, track,wire } from 'lwc';  
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { getBarcodeScanner } from 'lightning/mobileCapabilities'; 
import { getObjectInfo } from "lightning/uiObjectInfoApi";
import SHIPMENT from '@salesforce/schema/Shipment__c'; 
import shipmentRecordGet from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.shipmentRecordGet";
import shipmentRecordGet1 from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.shipmentRecordGet1";

// import updateBcon from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.updateBcon";

import createShipmentRecord from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.createShipmentRecord"; 
import createSecureBagRecords from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.createSecureBagRecords";
import createTrackingRecord from "@salesforce/apex/TMS_ScanningBarCodeWithoutShipment.createTrackingRecord";

import fetchCustomerDoc from "@salesforce/apex/Add_Shipment.fetchCustomerDoc";
import getAllSB from "@salesforce/apex/Add_Shipment.getAllSB";

import saveSecureBagPhoto from "@salesforce/apex/Add_Shipment.saveSecureBagPhoto";

import { NavigationMixin } from 'lightning/navigation';
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';

export default class secureBagPhoto  extends NavigationMixin(LightningElement) {
    // added extra fields
    @api shipment1id;
    @api consineeid;
    @api destadd;
    @api bvcser;
    @api prddes;
    @api test1=false;

    @api snn;   // shipping note number
    @api con_Acc;   //consine account
    @api Dest_Add; // Destination Address
    @api bvc_Ser;   // BVC Service
    @api Prd_Des;   // Product Descriptiom
    @api SHIP_ID;
    @track sNoteNo;
    @track CA;
    @track DAD;
    @track shid;
    @track hide = false;
    @track Becondisplay=false;
    // 
    @api shippingidno;
    @api pickupid;
    @track barCodeData = ''; 
    @track barcodeScanner;
    @track barcodeScanner1;
    @track scanningOptions;
    @track isShipmentFound ;
    @track secureBags=[];
    @track currentSecureBags = '';
    @track shipmentRecord;
    @track shipmentRecordId='';
    @track C_Doc_Id;
    @track secureBagRecord;
    @track shipmentCreationflage = false;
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
    @track allSB;
    @track allSBDummy;
    @track isLoad = false;
    @track beconId;

    
    get acceptedFormats() {
        return ['.pdf', '.png','.jpg','.jpeg','.mp4','.docs','.xlxs'];
    }

    addSB()
    {
        this.scanButton = false;
        this.isShipmentPage = true;
        this.isBagPage=false;
        this.allSB = this.allSBDummy;
        this.numberofbags=0;

    }
    @api consineeaccount;
    @api sippingidd;
    @api destinationaddress;
    @api productdescription;
    connectedCallback() {
        console.log('111111111111111110');
        if(this.test1==true)
        {
        this.SHIP_ID = this.shipment1id;
        this.con_Acc =this.consineeid;
        this.Prd_Des =this.prddes;
        this.Dest_Add = this.destadd;
        this.bvc_Ser = this.bvcser;
        }
        console.log('Inside Connected Callback');
        console.log('snn :'+this.snn);
        console.log('con_Acc :'+this.con_Acc);
        console.log('pickupid :'+this.pickupid);
        
        console.log('bvc_Ser :'+this.bvc_Ser);
        console.log('Prd_Des :'+this.Prd_Des);
        console.log('sippingidd :'+this.sippingidd);

        if(this.SHIP_ID =='' || this.SHIP_ID==null)
        {
                    console.log('NO SHIP_ID');
                    this.SHIP_ID =this.sippingidd;
        }

        if(this.Dest_Add =='' || this.Dest_Add==null)
        {
                    console.log('NO destinationaddress');
                    this.Dest_Add =this.destinationaddress;
        }
        if(this.Prd_Des =='' || this.Prd_Des==null)
        {
                    console.log('NO Prd_Des');
                    this.Prd_Des =this.productdescription;
        }        
        console.log('SHIP_ID :'+this.SHIP_ID);
        console.log('Dest_Add :'+this.Dest_Add);
        console.log('Prd_Des :'+this.Prd_Des);
        this.sNoteNo =this.snn;
        this.CA = this.con_Acc;
        this.DAD = this .Dest_Add;
        this.shipmentRecordId =this.SHIP_ID;
        this.shid = this.SHIP_ID;

        if(this.SHIP_ID =='' || this.SHIP_ID==null)
        {
            console.log('noooo ID');
                    this.shipmentRecordId =this.shippingidno;
                    this.shid = this.shippingidno;
        }

         if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => { 
                SHIPMENT_TRACKING.Geocode__Latitude__s = position.coords.latitude;
                SHIPMENT_TRACKING.Geocode__Longitude__s = position.coords.longitude; 
            });
        }
        fetchCustomerDoc({ 
            recId :this.shid
            
        }).then(result => {
            if (result) {
                console.log('Customer Doc Id :'+result.Id);
                this.C_Doc_Id = result.Id; // shipmentRecordId
            } else { 

            }

        }).catch(error => {
           /*
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Please scan a valid shipping note number. 181",
                    variant: "information"
                })
            );   
              */       
        });
        

      //  this.beginScanning();
       this.checkshipmentRecord1(this.SHIP_ID); 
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

    checkshipmentRecord1(shid) {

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

        shipmentRecordGet1({ 
            SHIP_ID :this.shid
            
        }).then(result => {
            if (result) {
                console.log('Got Shipment Id :'+result.Id);
                console.log('Got Shipment Number_of_Packages__c :'+result.Number_of_Packages__c);
                console.log('Got Shipment SNN :'+result.Shipping_Note_Number__c);
                this.isShipmentFound = true;
                this.shipmentCreationflage = false;
                this.shipmentRecord = result;
                this.shipmentRecordId = result.Id;
                this.numberofbags = this.shipmentRecord.Number_of_Packages__c;
                this.sNoteNo = result.Shipping_Note_Number__c;
                console.log('<== Shipment Record Shipping_Note_Number__c:'+this.shipmentRecord.Shipping_Note_Number__c);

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



    checkshipmentRecord(codeDatab, pickupId) {
        
        shipmentRecordGet({ 
            shippingNoteNumber: codeDatab,
            pickupID: pickupId
            
        }).then(result => {
            console.log('284 ');
            if (result) {                
                this.isShipmentFound = true;
                this.shipmentCreationflage = false;
                this.shipmentRecord = result;
                this.shipmentRecordId = result.Id;
                this.numberofbags = this.shipmentRecord.Number_of_Packages__c;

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
reloadBags()
{
                getAllSB({
                     shipId: this.shipmentRecordId
                     })
                .then(result => {
                    this.allSB = result; 
                })
                .catch(error => {
                   // this.error = error;
                }); 
                this.isBagPage=false;

}
@api totBags=0;
@api totBcons=0;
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
            this.numberofbags++;   
            this.totBags = this.totBags + 1; 
           // this.totBcons = this.totBags;                   
            if (this.numberofbags <= 0) {
                 
                this.numberofbags = 0; 
                this.completeButton= false;
                this.scanButton = true;
                this.reloadBags();
               // this.getAllSecureBags(shipmentRecordID);               
                // collect all Securebags related to Shipment
/*                                      
                 getAllSB({
                     shipId: this.SHIP_ID
                     })
                .then(result => {
                    this.allSB = result; 
                })
                .catch(error => {
                   // this.error = error;
                });
*/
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
            /*
            this.Becondisplay=true;
            this.isBagPage=false;
            */
            this.Becondisplay=false;
            this.isBagPage=true;            
            
        }).catch(erorr => { 
            
            /*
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
            } */

            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information ",
                    message: "Please scan by properly only 1 secure bag & if still issue persists then check the Status of  bag in Secure packaging.",
                    variant: "information"
                })
            );
        });
         
    } 

backToScan()
{
    this.scanButton=false;
    this.isShipmentPage = true;
}

  scanCompleted(event)
  {
                 this.numberofbags = 0; 
                this.completeButton= false;
                this.scanButton = true;
                this.reloadBags();     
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
                //this.checkshipmentRecord(this.barCodeData, pid); 
                this.checkshipmentRecord1(this.SHIP_ID); 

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
// skipping Beacon
skipBeacon(event)
{
                this.isBagPage = true;
                this.Becondisplay = false;   
               // this.totBcons = this.totBcons - 1; 
}
// getting for Becon
mapBeconwithSB(bid,sbid)
{
    /*
        updateBcon({
            beconid: bid,
            secbid: sbid
        }).then(result => {
            if(result!='No')
            {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Becon Added!',
                        variant: 'success',
                    }),
                );
                this.isBagPage = true;
                this.Becondisplay = false;
                this.totBcons = this.totBcons + 1;
            }
            else
            {
                this.beconId='';
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Error',
                        message: 'Please scan a Valid Beacon!',
                        variant: 'error',
                    }),
                );
                this.isBagPage = false;
                this.Becondisplay = true;                
            }
            
        }).catch(erorr => { 
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information ",
                    message: "Please scan by properly only 1 Becon & if still issue persists then check the Status of  Becon Record.",
                    variant: "information"
                })
            );
        });
        */			    
}

addBecon(event)
{
/*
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
*/


                    if (this.barcodeScanner.isAvailable()) 
                    {
                        this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => {
                                    this.beconId = scannedBarcode.value; 
                                    if (this.beconId != '' ) { 
                                        // this.tagbagWithShipment(this.secureBagsID, this.shipmentRecord.Id); 
                                        this.mapBeconwithSB(this.beconId,this.secureBagsID);
                                    }
                                    
                                }).catch((error) => { 
                                    this.barcodeScanner.endCapture();
                                    this.dispatchEvent(
                                        new ShowToastEvent({
                                            title: "Information",
                                            message: "Becon Failed to scan barcode, try again.",
                                            variant: "warning"
                                        })
                                    );
                                    
                                    this.isBagIdManual = true;
                                    this.bagManual = '';
                                    
                                    
                                }).finally(() => { 
                                    this.barcodeScanner.endCapture();
                                    
                                });	
					}
					else {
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


this.isBagPage = true;
this.Becondisplay = false;
}

// upto here code for Becon


    addSecureBags(event) {
        // send data to parent aura component

        const event12 = new CustomEvent('senddata', {
            detail: { data: false }
        });
        this.dispatchEvent(event12);



// upto here
        this.isShipmentPage = false;
        this.isBagPage = true;
        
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

                if (this.shipmentRecord != null) {
                    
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
                    this.isShipmentPage = true; 
                    this.isShippingNumberManual = true;
                    this.isBagPage = false; 
                } 
                
            });  

        } else {
            console.log('<==> 12.Shipment Rec : shipmentRecord :'+this.shipmentRecord.Id);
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
    }


    //Rafi Khan Code for Secure Bag Photo Upload
    uploadSecureBagPhoto(event) {
        this.isLoad = true;
        const file = event.target.files[0];
        let secureBagName = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeSBImage(file)
                    .then((resizedImage) => {
                        this.uploadSBImage(resizedImage,secureBagName);
                    })
                    .catch((error) => {
                        this.showToast('Error', 'Error resizing image.', 'error');
                    });
            };
            reader.readAsDataURL(file);
        } else {
            this.file = undefined;
        }
    }

    async uploadSBImage(resizedImage,secureBagName) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await saveSecureBagPhoto({
                fileData: resizedImage,
                secBagName : secureBagName
            }).then((result) => {
                this.isLoad = false;
                if(result){
                    this.showToast('Success', 'Secure Bag Photo Uploaded Successfully', 'success');
                }else{
                    this.showToast('Error', 'Secure Bag Photo Not Uploaded', 'error');
                }
            }).catch((error) => {
                this.showToast('Alert', 'Error in uploading Secure Bag Photo', 'warning');
            }).finally(() => {
                this.isLoading = false;
            });

    }

    async resizeSBImage(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const maxWidth = 800;
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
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
        console.log('PROCESS EDNING');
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
            
    const event12 = new CustomEvent('senddata1', {
                detail: { data: false }
            });
            this.dispatchEvent(event12);


        }
        /*
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.pickupid,
                objectApiName: 'Pickup__c', 
                actionName: 'view'
            },
        });
        */
        /*
        console.log('PICKUPID :'+this.pickupid);
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.shipmentRecord.Id,
                objectApiName: 'Shipment__c', 
                actionName: 'view'
            },
        });
        */
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.shipmentRecord.Pickup__c,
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
        this.isShipmentPage = true; 
        this.isBagPage = false;
        this.bagManual = '';
        this.isBagIdManual = false; 
        SHIPMENT.Destination_Pincode__c = null;
        SHIPMENT.Consignee_Name_TMS__c = null;
        SHIPMENT.Destination_Address_Name__c = null;
        SHIPMENT.Customer_Product_Category__c = null;
        SHIPMENT.Product_Description__c = null;
        SHIPMENT.Number_of_Packages__c = null;
       
       // eval("$A.get('e.force:refreshView').fire();"); 
    } 
}