import { LightningElement, api, track } from 'lwc';  
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { getBarcodeScanner } from 'lightning/mobileCapabilities'; 
import SHIPMENT from '@salesforce/schema/Shipment__c'; 
import PICKUP from '@salesforce/schema/Pickup__c'; 
import shipmentRecordGet from "@salesforce/apex/AddHyperlocalVaultOnShipment.shipmentRecordGet"; 

import createAddHyperlocalVaults from "@salesforce/apex/AddHyperlocalVaultOnShipment.createAddHyperlocalVaults";
import createAddHyperlocalVaultsForPickup from "@salesforce/apex/AddHyperlocalVaultOnShipment.createAddHyperlocalVaultsForPickup";

import getHyperlocalVault from "@salesforce/apex/AddHyperlocalVaultOnShipment.getHyperlocalVault";
import pickupRecordGet from "@salesforce/apex/AddHyperlocalVaultOnShipment.pickupRecordGet";
import saveSecureBagPhoto from "@salesforce/apex/AddHyperlocalVaultOnShipment.saveSecureBagPhoto";

import updateshipmentAndPickup from "@salesforce/apex/TMS_AddSecureBagOnShipment.updateshipmentAndPickup";


import saveShippingNotePhoto from "@salesforce/apex/TMS_AddSecureBagOnShipment.saveShippingNotePhoto";
import getAllSB from "@salesforce/apex/TMS_AddSecureBagOnShipment.getAllSB";
// import saveSecureBagPhoto from "@salesforce/apex/TMS_AddSecureBagOnShipment.saveSecureBagPhoto";


import { NavigationMixin } from 'lightning/navigation'; 
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';

export default class AddHyperlocalVault extends NavigationMixin(LightningElement) {
    
    @api recordId;
    @track barCodeData = ''; 
    @track barcodeScanner;
    @track scanningOptions;
    @track isShipmentFound ;
    @track secureBags=[];

    @track HyperlocalVault=[];

    @track currentSecureBags = '';
    @track shipmentRecord;
    @track pickupRecord;
    @track shipmentRecordId='';
    @track pickupRecordId='';
    @track secureBagRecord;
    @track shipmentCreationflage = true;
    // @track numberofbags = 0;
    @track numberofbags = 1;
    @track scanButton = false;
    @track completeButton = true;
    @track secureBagsID = ''; 
    @track sploadShippingNotePhoto = 0;
    @track sploadInvoicePhoto = 0;
    @track sploadSecureBagPhoto = 0;
    @track isShippingNumberManual = false;

    @track shippingNoteNumberManual = ''; 
    @track isShipmentPage = true;

    @track isBagPage = false;
    @track bagManual = '';
    @track isBagIdManual = true;

    @track isLoad = false;
    @track allSB;
    @track HyperlocalVaultList;
    
    

     get acceptedFormats() {
        return ['.png','.jpg','.jpeg'];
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
    

    handleNumberofPackagesChange(event) { 
    	PICKUP.No_of_Vaults__c = event.target.value;	
       // SHIPMENT.No_of_Vaults__c = event.target.value;
        this.numberofbags = event.target.value; 
    }


    checkshipmentRecord( dataRecordId ) { 
        shipmentRecordGet({ 
            shipmentRecordId: dataRecordId  
        }).then(result => {
            if (result) {
                this.isShipmentFound = true;
                this.shipmentCreationflage = false;
                this.shipmentRecord = result;
                this.shipmentRecordId = result.Id;
                this.numberofbags = this.shipmentRecord.No_of_Vaults__c;
                this.barCodeData =  result.Shipping_Note_Number__c;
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
// modified to Pickup
    checkPickupRecord( dataRecordId ) { 
        pickupRecordGet({ 
            pickupId: dataRecordId  
        }).then(result => {
            if (result) {
                console.log('122 result :'+JSON.stringify(result));
                this.isShipmentFound = true;
                this.shipmentCreationflage = false;
                this.pickupRecord = result;
                // this.shipmentRecord = result;
                // this.shipmentRecordId = result.Id;
                this.pickupRecordId = result.Id;
                this.numberofbags = this.pickupRecord.No_of_Vaults__c;
                this.barCodeData =  result.Name;
                this.addSecureBags();
            } else { 
                this.isShipmentFound = false;
                this.pickupRecordId = '';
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

    tagbagWithPickup(bagId, pickupId) {
        console.log('110 bagId: '+bagId);
        console.log('110 shipmentRecordID: '+pickupId);
        createAddHyperlocalVaultsForPickup({
            bagId: bagId,
            pickupId: pickupId

        }).then(result => {
            
            console.log('650 res:'+JSON.stringify(result));             
                let resString = JSON.stringify(result);
                let attachedVal;
                let mes;
                let fleetJobs = Object.entries(result).map(([key, value]) => {
                    attachedVal = value;
                    mes = key;
                return { key: key, ...value  };
                });

                
                console.log('650 mes:'+mes);
            if(mes=='success')
            {
                console.log('650 attachedVal:'+attachedVal);
                console.log('117 Got attachedVal :'+JSON.stringify(attachedVal));
                this.isBagIdManual = false;
                this.reloadHV();
                this.processScannedBarcode(attachedVal);
                this.numberofbags--;
                if (this.numberofbags <= 0) {
                    
                    this.numberofbags = 0; 
                    this.completeButton= false;
                    this.scanButton = true;
                    this.reloadHV();
                    //this.reloadBags();

                } else {
                    this.scanButton = false;
                    this.completeButton = true;
                }
                
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: 'Success',
                        message: 'Hyperlocal Vault Added!',
                        variant: 'success',
                    }),
                );
            }
            else
            {
                this.isLoad=false;
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Error ",
                        message: mes,
                        variant: "error"
                    })
                );
            }

            
        }).catch(erorr => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information ",
                    message: "Please scan by properly only 1 secure bag & if still issue persists then check the Status of  bag in Secure packaging.",
                    variant: "information"
                })
            );
            this.isBagIdManual = true;
            this.bagManual = '';
        }); 

    } 


    tagbagWithShipment(bagId, shipmentRecordID) {
        console.log('110 bagId: '+bagId);
        console.log('110 shipmentRecordID: '+shipmentRecordID);
        createAddHyperlocalVaults({
            bagId: bagId,
            shipmentID: shipmentRecordID

        }).then(result => {
            
            console.log('117 Got result :'+JSON.stringify(result));
            this.isBagIdManual = false;
            
            this.processScannedBarcode(result);
            this.numberofbags--;
            if (this.numberofbags <= 0) {
                 
                this.numberofbags = 0; 
                this.completeButton= false;
                this.scanButton = true;
                this.reloadHV();
                //this.reloadBags();

            } else {
                this.scanButton = false;
                this.completeButton = true;
            }
            
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Hyperlocal Vault Added!',
                    variant: 'success',
                }),
            );
            
        }).catch(erorr => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information ",
                    message: "Please scan by properly only 1 secure bag & if still issue persists then check the Status of  bag in Secure packaging.",
                    variant: "information"
                })
            );
            this.isBagIdManual = true;
            this.bagManual = '';
        }); 
    } 


  reloadHV()
  {
    getHyperlocalVault({
            pickupId: this.recordId
            })
    .then(result => {
        console.log('288 result:'+JSON.stringify(result));
        this.HyperlocalVaultList = result; 
        this.scanButton=true;
        this.completeButton = false;
        this.isLoad=false;
        
    })
    .catch(error => {
        console.log('293 error:'+error);
    }); 
    this.isBagPage=false;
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
                this.barcodeScanner.barcodeTypes.ITF,
                this.barcodeScanner.barcodeTypes.PDF_417,
                this.barcodeScanner.barcodeTypes.QR,
                this.barcodeScanner.barcodeTypes.UPC_A,
                this.barcodeScanner.barcodeTypes.UPC_E 
            ]
        }
        // this.checkshipmentRecord(this.recordId);
        this.checkPickupRecord(this.recordId);
                 
    }
    
    handleSecureBagsManualChange(event) {
        
        this.isLoad=true;
        this.bagManual = event.target.value; 
        let pid = this.pickupid;
        
        if(this.bagManual != '' && this.bagManual != null) { 
            this.secureBagsID = this.bagManual;
            this.tagbagWithPickup(this.bagManual, this.pickupRecord.Id);
           // this.tagbagWithShipment(this.bagManual, this.shipmentRecord.Id);
            
        } 
    }
    

    addSecureBags() {
			 
             this.isBagIdManual=true
			  this.isShipmentPage = false;
        this.isBagPage = true; 
        if (this.pickupRecord != null) {
            
            if (this.barcodeScanner.isAvailable()) {
                
                //this.barcodeScanner.resumeCapture().then((scannedBarcode) => {
                this.barcodeScanner.beginCapture(this.scanningOptions).then((scannedBarcode) => {

                    this.secureBagsID = scannedBarcode.value;
                    
                    if (this.secureBagsID != '') {
                        // this.tagbagWithShipment(this.secureBagsID, this.shipmentRecord.Id); 
                        this.tagbagWithPickup(this.secureBagsID, this.pickupRecord.Id);
                        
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
                    this.isBagIdManual = true;
                    this.bagManual = '';
                        
                }).finally(() => { 
                    this.barcodeScanner.endCapture();
                });
            } 
        } 
       
    }

    //Rafi Khan Code for Shipping Note Photo Upload
    uploadShippingNotePhoto(event) {
        this.isLoad = true;
        const file = event.target.files[0];
        let shippingNoteNumber = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeSNImage(file)
                    .then((resizedImage) => {
                        this.uploadSNImage(resizedImage,shippingNoteNumber);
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

    async uploadSNImage(resizedImage,shippingNoteNumber) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await saveShippingNotePhoto({
                fileData: resizedImage,
                sNN : shippingNoteNumber
            }).then((result) => {
                this.isLoad = false;
                let chkSNN = result;
                if(result){
                    this.showToast('Success', 'Shipping Note Photo Uploaded Successfully', 'success');
                }else{
                    this.showToast('Error', 'Shipping Note Photo Not Uploaded', 'error');
                }
            }).catch((error) => {
                this.showToast('Alert', 'Error in uploading Shipping Note Photo', 'warning');
            }).finally(() => {
                this.isLoad = false;
            });

    }

    async resizeSNImage(file) {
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
                    this.showToast('Success', 'Hyperlocal Vault Photo Uploaded Successfully', 'success');
                }else{
                    this.showToast('Error', 'Hyperlocal Vault Photo Not Uploaded', 'error');
                }
            }).catch((error) => {
                this.showToast('Alert', 'Error in uploading Hyperlocal Vault Photo', 'warning');
            }).finally(() => {
                this.isLoad = false;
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

    /*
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
    */
    
    processScannedBarcode(barcode) {
        // this.secureBags.push(barcode); 
        console.log('440 processScannedBarcode');
         this.HyperlocalVault.push(barcode);
    }
    
    
    endProcess(event) { 
        console.log('End Process Begins');
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'Completed !',
                    variant: 'success',
                }),
            ); 
            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: {
                    objectApiName: 'Pickup__c',
                    recordId: this.recordId, 
                    actionName: 'view'
                },
            }); 
            this.barCodeData = '';  
            this.secureBags=[];
            this.HyperlocalVault=[];
            this.HyperlocalVaultList=null;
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
    } 
}