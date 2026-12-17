import {LightningElement, api, track, wire} from 'lwc';
import {NavigationMixin} from 'lightning/navigation';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import {getBarcodeScanner} from 'lightning/mobileCapabilities';
import {loadScript} from 'lightning/platformResourceLoader';
import signaturePadURL from '@salesforce/resourceUrl/signature_pad';
import DELIVERY from '@salesforce/schema/Delivery__c';

import getAllVault from "@salesforce/apex/ThomasDeliveryController.getAllVault";
import getshipmetID from '@salesforce/apex/ThomasDeliveryController.getshipmetID';
import bagBySecureBagId from "@salesforce/apex/ThomasDeliveryController.bagBySecureBagId";
import saveVaultPhoto from "@salesforce/apex/ThomasDeliveryController.saveVaultPhoto";
import getUserInfo from '@salesforce/apex/ThomasDeliveryController.getUserInfo';
import saveReceiverIdPhoto from '@salesforce/apex/ThomasDeliveryController.saveReceiverIdPhoto';
import saveSign from '@salesforce/apex/ThomasDeliveryController.saveSign';
import podUpload from '@salesforce/apex/ThomasDeliveryController.podUpload';
import vaultNearIDUpload from '@salesforce/apex/ThomasDeliveryController.vaultNearIDUpload';


export default class ThomasDelivery extends NavigationMixin(LightningElement) {
    @api recordId;
    @track isLoading = false;
    @track bagRecord = [];
    @track allBags = false;
    @track temp = false;
    @track currentSecureBags = [];
    @track isPhotoUploaded = false;
    @track showNextButton = false;
    @track isVaultScan = true;
    @track bagArray = [];
    @track isCheckeBoxChecked = false;
    @track isVaultImageUploaded = false;
    @track selectedSelectedShipment = [];
    @track selectedbag = [];
    @track tmpResult = false;
    
    acceptedFormats = 'image/*';

    @wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }

    @wire(getshipmetID, {
        recId: '$recordId'
    })
    wiredshipmentId({
        data,
        error
    }) {
        if (data) {

            this.shipmentId = data.Shipment__c;
            this.error = undefined;
        } else {
            this.data = undefined;
            this.error = error;
            
        }
    }

    connectedCallback() {
        
        this.isLoading = false;
        this.allBags = false;
        this.scanBag = false;
        this.showNextButton = false;
        
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => {
                this.latitude = position.coords.latitude;
                this.longitude = position.coords.longitude;
                console.log('In connectedCallback this.latitude'+this.latitude);
                console.log('In connectedCallback this.longitude'+this.longitude);
            });
        }
        console.log('In connectedCallback this.username = '+this.username);
        console.log('In connectedCallback new Date().toLocaleString()'+new Date().toLocaleString());
        
        this.callingAnotherMethod();
        this.idSignatureView = true;
        //this.showHyperlocalVaultsData();
        //this.temp = true;             // for my testing purpose only.

    }

    showHyperlocalVaultsData() {
        getAllVault({
            deliveryId: this.recordId
        }).then(result => {
            this.bagRecord = result;
            
            this.shipmentIds = new Set(
                this.bagRecord
                    .map(record => record.Shipment__c)
                    .filter(id => id)
            );

            console.log('Shipment Ids Set:', this.shipmentIds);
            
            this.scanBag = true;
            this.allBags = true;
            this.showNextButton = true;
                
            this.isLoading = false;
        }).catch(error => {
            console.error('Error fetching Vault:', error);
            this.showToast('Error', 'Failed to load Vault.', 'error');
            this.isLoading = false;
        }).finally(() => {
            this.isLoading = false;
            this.idSignatureView = false;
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

    beginScanning() {
        console.log('Inside beginScanning');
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
        this.vaultScanning();

    }

    vaultScanning() {
        
        if (this.barcodeScanner.isAvailable()) {
            this.showGeneralMsg = false;
            this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => {
                this.secureBagID = result.value;
                if (this.secureBagID != null && this.secureBagID != '') {
                    this.isLoading = true;
                    this.isLoad = true;
                    this.fetchSecureBagByID(this.secureBagID);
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

                this.isLoading = false;
                this.isLoad = false;
                this.scanBag = false;
                

            }).finally(() => {
                this.barcodeScanner.endCapture();
                this.isLoading = false;
                this.scanBag = false;
                
            });

        } else {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Information",
                    message: "Scanner not available or turned off.",
                    variant: "information"
                })
            );

            this.isLoading = false;
            this.scanBag = false;
            
        }
    }

    fetchSecureBagByID(barcodeValue) {
        if (barcodeValue != null) {
            bagBySecureBagId({
                bagId: barcodeValue
            }).then(data => {
                this.allBags = true;
                let result;
                if (data.shipmentRecordMap) {
                    this.isLoading = false;
                    this.isLoad = false;
                    result = new Map(Object.entries(data.shipmentRecordMap));
                }
                console.log('result : ',result);
                this.currentSecureBags = result.get(barcodeValue);
                console.log('this.currentSecureBags : ',this.currentSecureBags);
                let checkFlagForBagAvailable = true;
                console.log('### this.bagRecord :',JSON.stringify(this.bagRecord));
                for (let i = 0; i < this.bagRecord.length; i++) {
                    console.log('this.bagRecord[i].Name : ',this.bagRecord[i].Name);
                    console.log('this.currentSecureBags.Name : ',this.currentSecureBags.Name);
                    if (this.bagRecord[i].Name == this.currentSecureBags.Name) {
                        checkFlagForBagAvailable = true;
                        break;
                    } else {
                        checkFlagForBagAvailable = false;
                    }
                }
                console.log('checkFlagForBagAvailable : ',checkFlagForBagAvailable);

                if (checkFlagForBagAvailable) {
                    if (this.bagArray.length > 0) {
                        console.log('this.currentSecureBags.Id : ',this.currentSecureBags.Id);
                        const tmpArray = this.bagArray.filter(value => value.Id === this.currentSecureBags.Id);
                        if (tmpArray.length > 0) {
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert: ",
                                    message: "Hyperlocal Vault is already scanned",
                                    variant: "warning"
                                })
                            );

                        } else {
                            this.bagArray.push(this.currentSecureBags);
                            for (let i = 0; i < this.bagRecord.length; i++) {
                                if (this.bagRecord[i].Name == this.currentSecureBags.Name) {
                                    if (this.bagRecord[i].Name == this.currentSecureBags.Name) {
                                        this.bagRecord[i].checkId = true;
                                        this.bagRecord[i].isPhotoUploaded = false;
                                    } else {
                                        this.bagRecord[i].checkId = true;
                                        //this.bagRecord[i].isPhotoUploaded = true;
                                    }
                                }
                            }
                            this.showNextButton = true;
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Success",
                                    message: " Scanning complete.",
                                    variant: "success"
                                })
                            );
                        }

                    } else {
                        this.bagArray.push(this.currentSecureBags);

                        for (let i = 0; i < this.bagRecord.length; i++) {
                            if (this.bagRecord[i].Name == this.currentSecureBags.Name) {
                                this.bagRecord[i].checkId = true;
                                this.isCheckeBoxChecked = true;
                                this.bagRecord[i].isPhotoUploaded = false;
                            } else {
                                this.bagRecord[i].checkId = false;
                                //this.bagRecord[i].isPhotoUploaded = true;
                            }
                        }
                        console.log('this.isCheckeBoxChecked : ',this.isCheckeBoxChecked);
                        this.showNextButton = true;
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Success",
                                message: " Scanning complete.",
                                variant: "success"
                            })
                        );
                    }
                } else {
                    for (let i = 0; i < this.bagRecord.length; i++) {
                        if (this.bagRecord[i].checkId == true) {
                            this.bagRecord[i].isPhotoUploaded = false;
                        } else {
                            this.bagRecord[i].isPhotoUploaded = true;
                        }
                    }

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "warning",
                            message: " This Hyperlocal Vault is not associated with delivery",
                            variant: "warning"
                        })
                    );
                }

                this.scanBag = true;

            }).catch(error => {
                				
				this.showToast('Error', 'Please Scan Valid Hyperlocal Vault', 'error');
                this.scanBag = true;
                this.allBags = true;
                this.isLoading = false;
                this.isLoad = false;
                
            }).finally(() => {
                this.isLoading = false;

            });
        } else {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Alert",
                    message: "Something is wrong",
                    variant: "warning"
                })
            );
        }
    }

    proceedWithSelection() {
            const selectedSNNs = this.bagRecord.filter(item => item.checkId);

            if (selectedSNNs.length === 0) {
                this.showToast('Error', 'Please select at least one Shipping Note Number.', 'error');
                return;
            }

            this.shippingNoteNumberDetails();
        
    }

    
    shippingNoteNumberDetails(event) {
        console.log('this.isVaultImageUploaded : ',this.isVaultImageUploaded);
        console.log('this.isCheckeBoxChecked : ',this.isCheckeBoxChecked);
        if (this.isVaultImageUploaded && this.isCheckeBoxChecked) {
            this.isLoading = false;
            this.isLoad = false;
            this.allBags = false;
            this.scanBag = false;
            this.allSNN = false;
            this.idSignatureView = true;
            
            this.temp = false;
            this.callingAnotherMethod();
        } else {
            this.showToast(
                'Error',
                `Please scan Hyperlocal Vault or Upload image`,
                'error'
            );
        }
    
    }

    callingAnotherMethod() {
        //this.isLoading = true;
        if (this.sigPadInitialized) {
            return;
        }
        this.sigPadInitialized = true;

        Promise.all([
                loadScript(this, signaturePadURL)
            ]).then(() => {
                this.initialize();
            }).catch(erorr => {
                if (erorr) {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Error",
                            message: "Alert : Unknown Error. (while reload Check Setting)",
                            variant: "warning"
                        })
                    );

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
            }).finally(() => {
                this.isLoading = false;
            });

    }

    initialize() {
        const canvas = this.template.querySelector('canvas.signature-pad');
        this.signaturePad = new window.SignaturePad(canvas);
    }

    handleConsigneeNameChange(event) {
        DELIVERY.Consignee_Name__c = event.target.value;
    }

    handleConsigneeDesignationChange(event) {
        DELIVERY.Consignee_Designation__c = event.target.value;
    }

    
    checkedAllSNN(event) {
            // Reset "Select All" checkbox to false if proceedWithoutPOD is not true
            event.target.checked = false;
            this.isSelectAll = false;
        
    }

    handleVaultSelectionChange(event) {
        const vaultId = event.target.value;
        const isChecked = event.target.checked;

        this.bagRecord = this.bagRecord.map(item =>
            item.Id === vaultId ? { ...item, checkId: isChecked } : item
        );

        this.selectedbag = this.bagRecord.filter(item => item.checkId);
        this.showNextButton = this.selectedbag.length > 0;
    }



    //Code for Secure Bag Photo Upload
    uploadVaultPhoto(event) {
        this.isLoading = true;
        const file = event.target.files[0];

        if (!file.type.startsWith("image/")) {
            this.showToast('Error', 'Only image files are allowed. Please select a valid image (JPEG, PNG, etc.).', 'error');
            this.isLoading = false;
            this.isLoad = false;
            return;
        }

        let vaultName = event.target.name;
        console.log('to upload vaultName : ',vaultName);
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeSBImage(file)
                    .then((resizedImage) => {
                        this.uploadSBImage(resizedImage,vaultName);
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

    async uploadSBImage(resizedImage,vaultName) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }

        console.log('resizedImage : ',resizedImage);
        console.log('vaultName : ',vaultName);

        await saveVaultPhoto({
                fileData: resizedImage,
                vaultName : vaultName
            }).then((result) => {
                this.isLoading = false;
                if(result){

                    for (let i = 0; i < this.bagRecord.length; i++){
                        if(this.bagRecord[i].Shipment__c==result.Shipment__c){
                            if(this.bagRecord[i].Secure_Packaging__r.Name==result.Secure_Packaging__r.Name){
                                this.bagRecord[i].isPhotoUploaded = true;
                                this.isVaultImageUploaded = true;
                            }
                        }
                    }

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: "Hyperlocal Vault Photo Uploaded Successfully",
                            variant: "success"
                        })
                    );
                }else{
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Error",
                            message: "Hyperlocal Vault Photo Not Uploaded",
                            variant: "error"
                        })
                    );
                }
            }).catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Alert",
                        message: "Error in uploading Hyperlocal Vault Photo",
                        variant: "warning"
                    })
                );
            }).finally(() => {
                this.isLoading = false;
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
                    const maxWidth = 1200;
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
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';

                    ctx.drawImage(img, 0, 0, width, height);

                    // Add annotation
                    ctx.font = 'bold 15px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
                    ctx.lineWidth = 1;
                    const yStart = canvas.height - 60;
                    ctx.strokeText(`Username: ${this.username}`, 10, yStart);
                    ctx.fillText(`Username: ${this.username}`, 10, yStart);

                    ctx.strokeText(`Datetime: ${new Date().toLocaleString()}`, 10, yStart + 15);
                    ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, yStart + 15);

                    ctx.strokeText(`Latitude: ${this.latitude}`, 10, yStart + 30);
                    ctx.fillText(`Latitude: ${this.latitude}`, 10, yStart + 30);

                    ctx.strokeText(`Longitude: ${this.longitude}`, 10, yStart + 45);
                    ctx.fillText(`Longitude: ${this.longitude}`, 10, yStart + 45);

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.95);
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }


    //Code for ReceiverId Photo Upload
    uploadIDPhoto(event) {
        this.isLoading = true;
        const file = event.target.files[0];

        if (!file.type.startsWith("image/")) {
            this.showToast('Error', 'Only image files are allowed. Please select a valid image (JPEG, PNG, etc.).', 'error');
            this.isLoading = false;
            this.isLoad = false;
            return;
        }

        if (file) {
            this.file = file;
            console.log('this.file : ',this.file);
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeIDImage(file)
                    .then((resizedImage) => {
                        this.uploadIDImage(resizedImage);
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

    async uploadIDImage(resizedImage) {
        console.log('Inside uploadIDImage');
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }

        
        console.log('this.bagRecord : '+this.bagRecord);
        console.log('this.bagRecord.length : ',this.bagRecord.length);
        for (let i = 0; i < this.bagRecord.length; i++) {
            console.log('this.bagRecord[i].checkId : ',this.bagRecord[i].checkId);
            if (this.bagRecord[i].checkId == true) {
                this.selectedbag.push(this.bagRecord[i]);
                console.log('this.selectedbag : ',this.selectedbag);
                console.log('this.bagRecord[i].Shipment__r : ',this.bagRecord[i].Shipment__r);
                this.selectedSelectedShipment.push(this.bagRecord[i].Shipment__r);
                console.log('this.selectedSelectedShipment : ',this.selectedSelectedShipment);
            }
        }
        console.log('this.selectedSelectedShipment : ',this.selectedSelectedShipment);

        await saveReceiverIdPhoto({
                shipId: this.shipmentId,
                fileData: resizedImage
            }).then((result) => {
                this.isLoading = false;
                this.tmpResult = result;

                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Success",
                        message: "Receiver Photo ID Uploaded Successfully",
                        variant: "success"
                    })
                );

            }).catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Alert",
                        message: "Error in uploading Receiver Photo ID",
                        variant: "warning"
                    })
                );
            }).finally(() => {
                this.isLoading = false;
            });

    }

    async resizeIDImage(file) {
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

                    ctx.font = '15px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
					ctx.fillText(`Username: ${this.username}`, 10, canvas.height - 60);
					ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, canvas.height - 45);
                    ctx.fillText(`Latitude: ${this.latitude}`, 10, canvas.height - 30);
                    ctx.fillText(`Longitude: ${this.longitude}`, 10, canvas.height - 15);

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                    console.log('resizedImage',resizedImage);
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }


    podUploadChange(event) {
        this.isLoading = true;
        const file = event.target.files[0];
        let deliveryId =this.recordId;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeImage(file)
                    .then((resizedImage) => {
                        this.uploadImage(resizedImage, deliveryId);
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

    async uploadImage(resizedImage, delveryId) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await podUpload({
                fileData: resizedImage,
                delId: delveryId
            }).then((result) => {
                if (result) {
                    
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: "POD Uploaded Successfully.",
                            variant: "success"
                        })
                    );
                            
                } else {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Error",
                            message: "Please upload POD",
                            variant: "error"
                        })
                    );
                }

            }).catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Alert",
                        message: "Error in uploading POD",
                        variant: "warning"
                    })
                );
            });
            this.isLoading = false;

    }

    async resizeImage(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const maxWidth = 1200;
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
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';

                    ctx.drawImage(img, 0, 0, width, height);

                    ctx.font = 'bold 15px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
                    ctx.lineWidth = 1;
                    const yStart = canvas.height - 60;
                    ctx.strokeText(`Username: ${this.username}`, 10, yStart);
                    ctx.fillText(`Username: ${this.username}`, 10, yStart);

                    ctx.strokeText(`Datetime: ${new Date().toLocaleString()}`, 10, yStart + 15);
                    ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, yStart + 15);

                    ctx.strokeText(`Latitude: ${this.latitude}`, 10, yStart + 30);
                    ctx.fillText(`Latitude: ${this.latitude}`, 10, yStart + 30);

                    ctx.strokeText(`Longitude: ${this.longitude}`, 10, yStart + 45);
                    ctx.fillText(`Longitude: ${this.longitude}`, 10, yStart + 45);

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.9);
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }


    uploadVaultNearIDPhoto(event) {
        this.isLoading = true;
        const file = event.target.files[0];
        let deliveryId =this.recordId;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeVailtNearIDImage(file)
                    .then((resizedImage) => {
                        this.uploadVaultNearIDImage(resizedImage, deliveryId);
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

    async uploadVaultNearIDImage(resizedImage, delveryId) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await vaultNearIDUpload({
                fileData: resizedImage,
                delId: delveryId
            }).then((result) => {
                if (result) {
                    
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: "Vault Photo Uploaded Successfully.",
                            variant: "success"
                        })
                    );
                            
                } else {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Error",
                            message: "Please upload Vault Photo",
                            variant: "error"
                        })
                    );
                }

            }).catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Alert",
                        message: "Error in uploading Vault Photo",
                        variant: "warning"
                    })
                );
            });
            this.isLoading = false;

    }

    async resizeVailtNearIDImage(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const maxWidth = 1200;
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
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';

                    ctx.drawImage(img, 0, 0, width, height);

                    ctx.font = 'bold 15px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
                    ctx.lineWidth = 1;
                    const yStart = canvas.height - 60;
                    ctx.strokeText(`Username: ${this.username}`, 10, yStart);
                    ctx.fillText(`Username: ${this.username}`, 10, yStart);

                    ctx.strokeText(`Datetime: ${new Date().toLocaleString()}`, 10, yStart + 15);
                    ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, yStart + 15);

                    ctx.strokeText(`Latitude: ${this.latitude}`, 10, yStart + 30);
                    ctx.fillText(`Latitude: ${this.latitude}`, 10, yStart + 30);

                    ctx.strokeText(`Longitude: ${this.longitude}`, 10, yStart + 45);
                    ctx.fillText(`Longitude: ${this.longitude}`, 10, yStart + 45);

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.9);
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }



    /*
    handleChange(event){
        this.secureBagID = event.target.value;
        this.secureBagID = this.secureBagID.trim();
        console.log('this.secureBagID :'+this.secureBagID);
        if (this.secureBagID != null && this.secureBagID != '') {
            this.secureBagID = this.secureBagID.toUpperCase();
            this.fetchSecureBagByID(this.secureBagID);
        }
    }
    */

    handleClick() {

        if(this.tmpResult){

            this.isLoading = true;
            this.isLoad = true;
            let tempRecord = [];

            if(this.selectedbag != null || this.selectedbag.length > 0 || this.selectedbag) {
                this.selectedbag.forEach((item, index) => {
                    tempRecord.push(item);
                });
            }

            console.log('final bagRecords : ',this.bagRecord);
            console.log('final bagRecords.length : ',this.bagRecord.length);
            console.log('final tempRecord.length : ',tempRecord.length);
            //if(tempRecord.length > 0){
                var convertedDataURI = this.signaturePad.toDataURL().replace(/^data:image\/(png|jpg);base64,/, "");
                console.log('convertedDataURI : ',convertedDataURI);
                console.log('this.recordId : ',this.recordId);
                console.log('DELIVERY : ',DELIVERY);
                saveSign({
                    strSignElement: convertedDataURI,
                    recId: this.recordId,
                    deliveryData: DELIVERY
                }).then(result => {
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: 'Success',
                            message: 'Scanning Completed & File created with Signature',
                            variant: 'success',
                        }),
                    );
                    this.isLoad = false;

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
                    
                    eval("$A.get('e.force:refreshView').fire();");

                }).catch(erorr => {
                    if (erorr) {
                        this.isLoad = false;
                        this.dispatchEvent(
                            new ShowToastEvent({
                                title: "Error",
                                message: "Alert : Record Saved Completed and Unknown Error. (while reload component)",
                                variant: "warning"
                            })
                        );
                        this.isLoad = false;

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
                }).finally(() => {
                    this.isLoading = false;
                    this.isLoad = false;
                    this.shipmentRecord;
                    this.consigneeName = '';
                    this.addressId = '';
                });

            /*} else {
                this.showToast('Error', 'Hyperlocal Vault Data is missing', 'error');
                this.isLoading = false;
                this.isLoad = false;
            }*/

        }else{
            this.showToast('Error', 'Upload Receiver Id', 'error');
            this.isLoading = false;
            this.isLoad = false;
        }
        
    }

    
}