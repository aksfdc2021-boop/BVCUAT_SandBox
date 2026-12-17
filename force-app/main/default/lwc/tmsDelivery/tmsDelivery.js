import {LightningElement, api, track, wire} from 'lwc';
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import {NavigationMixin} from 'lightning/navigation';
import {loadScript} from 'lightning/platformResourceLoader';
import signaturePadURL from '@salesforce/resourceUrl/signature_pad';
import DELIVERY from '@salesforce/schema/Delivery__c';
import {getBarcodeScanner} from 'lightning/mobileCapabilities';

// added by imran
//import saveSNPhoto from '@salesforce/apex/TSM_SignatureHelper.saveSNPhoto';
//import saveIdPhoto from '@salesforce/apex/TSM_SignatureHelper.saveIdPhoto';
//added by rafi
/*import allSecureBagGet from "@salesforce/apex/TMS_DeliveryController.allSecureBagGet";
import insertUpdateRecord from "@salesforce/apex/TMS_DeliveryController.insertUpdateRecord";
import saveSign from '@salesforce/apex/TSM_SignatureHelper.saveSign';
import getshipmetID from '@salesforce/apex/TSM_SignatureHelper.getshipmetID';
import podUpload from '@salesforce/apex/TSM_SignatureHelper.podUpload';
import saveReceiverIdPhoto from '@salesforce/apex/TSM_SignatureHelper.saveReceiverIdPhoto';
import saveSecureBagPhoto from "@salesforce/apex/TSM_SignatureHelper.saveSecureBagPhoto";
import bagBySecureBagId from "@salesforce/apex/TMS_DeliveryController.bagBySecureBagId";
import getUserInfo from '@salesforce/apex/TMS_DeliveryController.getUserInfo';
import getDeliveryOTP from '@salesforce/apex/TSM_SignatureHelper.getDeliveryOTP';*/
//import otpVerified from '@salesforce/apex/TSM_SignatureHelper.otpVerified';

import allSecureBagGet from "@salesforce/apex/TSM_SignatureHelper.allSecureBagGet";
import insertUpdateRecord from "@salesforce/apex/TSM_SignatureHelper.insertUpdateRecord";
import saveSign from '@salesforce/apex/TSM_SignatureHelper.saveSign';
import getshipmetID from '@salesforce/apex/TSM_SignatureHelper.getshipmetID';
import podUpload from '@salesforce/apex/TSM_SignatureHelper.podUpload';
import saveReceiverIdPhoto from '@salesforce/apex/TSM_SignatureHelper.saveReceiverIdPhoto';
import saveSecureBagPhoto from "@salesforce/apex/TSM_SignatureHelper.saveSecureBagPhoto";
import bagBySecureBagId from "@salesforce/apex/TSM_SignatureHelper.bagBySecureBagId";
import getUserInfo from '@salesforce/apex/TSM_SignatureHelper.getUserInfo';
import getDeliveryOTP from '@salesforce/apex/TSM_SignatureHelper.getDeliveryOTP';


const columns = [
    {label: 'Shipping Note Number', fieldName: 'Shipping_Note_Number__c', type: 'text' },
    {label: 'Bag', fieldName: 'Secure_Packaging_Identifier__c', type: 'text' },
    //{ label: 'SNN File Upload', type: 'action', typeAttributes: { iconName: 'utility:upload', label: 'Upload', name: 'upload_shipping_note_number' } }
    {
        label: 'SNN File Upload',
        type: 'button',
        initialWidth: 200,
        typeAttributes: {
            iconName: 'utility:upload',
            label: 'Upload',
            name: 'upload_file',
            //disabled: { fieldName: 'disableUploadButton' }
        }
    }

];

export default class TmsDelivery extends NavigationMixin(LightningElement) {

    @track columns = columns;
    @api recordId;
    @track bagRecord = [];
    @track selectedbag = [];
    @track trackingInsert;
    //@track shipmentView = false;
    @track idSignatureView = false;
    @track isLoading = false;
    @track erorrmessage = '';
    @track trackinglist;
    @track shippngNoteNumberArray = [];
    @api trackinglist;
    sigPadInitialized = false;
    canvasWidth = 316;
    canvasHeight = 200;
    @track shipmentRecord;
    @track consigneeName = '';
    @track addressId = '';
    @track OTPScreen = false;

    @track shipmentId;
    @track tempRecord = [];
    @track deliveryId;
    @track isChecked = false;
    @track shippingNoteNumber;
    @track secureBagID = '';
    @track bagArray = [];
    @track currentSecureBags = [];
    @track updateBags = [];
    // @track totalBagLength=0;
    @track scanBag = false;
    @track withBulkPOD = false;
    @track showCameraScan = true;
    @track hideDataTable = false;
    @track allBags = false;
    @track showGeneralMsg = true;
    @track isTest = false;
    @track showNextButton = false;
    @track shippingNoteNumberRecords = [];
    @track allSNN = false;
    @track tmpResult = false;
    @track snnObjectArray = [];
    @track snnObjectMap = {};
    @track isLoad = false;
    @track selectedSelectedShipment = [];
    @track tmpBagList = [];
    @track proceedWithoutPOD = false;
    @track withBulkPODDisabled=true;
    @track deliveyData;
    @track otp;
    @track otpFromDelivery = [];
    @track deliverySNN = '';
    @track deliveryContactName = '';
    @track deliveryEmail = '';
    @track deliveryContact = '';
    @track isNotBulkDelivery = true;
    @track isSelectAll = false;
    @track bulkDelivery = false;

    @track otp1 = '';
    @track otp2 = '';
    @track otp3 = '';
    @track otp4 = '';

    @track otp1Disabled = false;
    @track otp2Disabled = false;
    @track otp3Disabled = false;
    @track otp4Disabled = false;

    @track remainingAttempts = 3;


    @track refreshToCheckUIChanges = false;
    @track isOtpRequired = true;
    @track isOTPVerified = false;
    

    handleConsigneeNameChange(event) {
        DELIVERY.Consignee_Name__c = event.target.value;
    }

    handleConsigneeDesignationChange(event) {
        DELIVERY.Consignee_Designation__c = event.target.value;
    }

/*
    @wire(getshipmetID, {
        recId: '$recordId'
    })
    wiredshipmentId({
        data,
        error
    }) {
        if (data) {

            this.shipmentId = data.Shipment__r.Id;
            this.deliveryId = data.Id;
            this.shippingNoteNumber = data.Shipping_Note_Number__c;
            this.error = undefined;
        } else {
            this.data = undefined;
            this.error = error;
            console.log('you are in error : ', this.error);
        }
    }
    */
    @wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }


    connectedCallback() {

        this.isLoading = false;
        //this.shipmentView = false;
        this.allBags = false;
        this.scanBag = false;
        this.withBulkPOD = false;
        this.withBulkPODDisabled=true;
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => {
                SHIPMENT_TRACKING.Geocode__Latitude__s = position.coords.latitude;
                SHIPMENT_TRACKING.Geocode__Longitude__s = position.coords.longitude;
                this.latitude = position.coords.latitude;
                this.longitude = position.coords.longitude;
                console.log('In connectedCallback this.latitude'+this.latitude);
                console.log('In connectedCallback this.longitude'+this.longitude);
            });
        }
        console.log('In connectedCallback this.username'+this.username);
        console.log('In connectedCallback new Date().toLocaleString()'+new Date().toLocaleString());
        
        //Added By Rafi Khan starts

        //this.beginScanning();
        this.deliveryDataRelatedToOTP(this.recordId);
        this.showDataSecureBags();

        //this.OTPScreen = true;

    }

    deliveryDataRelatedToOTP(recID){
        console.log('206 recID :'+recID);
        getDeliveryOTP({
            recId:recID
        }).then(result =>{
            console.log('210 result :'+JSON.stringify(result));
            // this.deliverySNN = result.Shipping_Note_Number__c;
            this.deliveryContactName = result.Consignee_Contact_Person__c;
            this.deliveryContact = result.Consignee_Contact__c;
            this.deliveryEmail = result.Consignee_Email__c;
            this.isOtpRequired = result.Is_OTP_Required__c;
            this.otp = result.OTP__c;
            if(this.otp != undefined){

                this.OTPScreen = true;
                this.scanBag = false;
                this.allBags = false;
                this.withBulkPOD = false;
                this.template.querySelector('[name=otp1]').focus();

            }else{
                this.OTPScreen = false;
                this.scanBag = true;
                this.allBags = true;
                //this.withBulkPOD = true;
                
            }
                
            console.log('this.otp from delivery : '+this.otp);
            
        }).catch(error=>{
            console.log('You are in catch block.');
        })

    }

    handleInputChange(event) {
        const { name, value } = event.target;
        
        const numericValue = value.replace(/[^0-9]/g, '').substring(0, 1);
        this[name] = numericValue;

        if (numericValue && name !== 'otp4') {
            const currentIndex = parseInt(name[3]);
            const nextIndex = currentIndex + 1;
            const nextField = 'otp' + nextIndex;
            this[nextField + 'Disabled'] = false;
            
            console.log('Current Field: '+ name);
            console.log('Numeric Value: '+ numericValue);
            console.log('Next Field: '+ nextField);
            this.template.querySelector('[name="' + nextField + '"]').focus();
        
        }
    }

    verifyOTP(){
        
        const otp = this.otp1 + this.otp2 + this.otp3 + this.otp4;
		console.log('264 Entered OTP :'+otp);
		console.log('OTP = ',this.otp);

        if(this.otp != null && this.otp != ''){

            if(otp==this.otp){
                this.isOTPVerified = true;
                /*otpVerified({
                    recId : this.recordId
                }).then(result =>{
                    this.showToast('Notification','OTP verification is completed','success');
                    this.scanBag = true;  
                    this.OTPScreen = false;
                    this.allBags = true;
                }).catch(error =>{
                    this.showToast('Error','Error while marking OTP verified true','error');
                })*/
                this.showToast('Notification','OTP verification is completed','success');
                this.scanBag = true;  
                this.OTPScreen = false;
                this.allBags = true;
                
            } else {
                this.remainingAttempts--;
                this.showToast('Notification', 'Incorrect OTP, please try again. Remaining attempts: ' + this.remainingAttempts, 'error');
                this.otp1 = '';
                this.otp2 = '';
                this.otp3 = '';
                this.otp4 = '';
                if (this.remainingAttempts <= 0) {
                    this.otp1Disabled = true;
                    this.otp2Disabled = true;
                    this.otp3Disabled = true;
                    this.otp4Disabled = true;
                } else {
                    this.template.querySelector('[name=otp1]').focus();
                }
                            
            }

        } 
        console.log('305 this.bagRecord  '+JSON.stringify(this.bagRecord));
    }

    continueWithoutOTP(){
        this.OTPScreen = false;
        this.scanBag = true;
        this.allBags = true;
        //this.withBulkPOD = true;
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
        this.bagScanning();

    }

    bagScanning() {
        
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
                //this.shipmentView = true;

            }).finally(() => {
                this.barcodeScanner.endCapture();
                this.isLoading = false;
                this.scanBag = false;
                //this.shipmentView = true;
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
            //this.shipmentView = true;
        }
    }

    /*showDataSecureBags() {
        allSecureBagGet({
            deliveryId: this.recordId
        }).then(result => {
            if (result && result.length > 0) {
                this.bagRecord = result;

                //code added to check BulkDelivery__c
                //let totalRecordsLength = result.length;
                for(let i = 0; i < result.length ; i++){
                    //console.log('result[i].Shipment__r.Destination_Address_Name__r.BulkDelivery__c '+JSON.stringify(result[i].Shipment__r.Destination_Address_Name__r.BulkDelivery__c));
                    if(result[i].Shipment__r.Destination_Address_Name__r.BulkDelivery__c == true){
                        this.proceedWithoutPOD = true;
                        
                        if(this.OTPScreen){
                            this.withBulkPOD = false;
                        } else {
                            
                            this.withBulkPOD = true;
                            this.isNotBulkDelivery = false;
                            this.showNextButton = true;

                        }
                        
                        console.log('this.proceedWithoutPOD '+this.proceedWithoutPOD);
                        break;
                    } 
                    
                }
                //upto here

            }
            this.isLoading = false;

        }).catch(error => {
            if (error) {
                if (Array.isArray(error.body)) {
                    this.erorrmessage = error.body.map(e => e.message).join(', ');
                } else if (typeof error.body.message === 'string') {
                    this.erorrmessage = error.body.message;
                }
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Alert",
                        message: "Alert : " + this.erorrmessage + ".",
                        variant: "warning"
                    })
                );
            }

            this.isLoading = false;
        }).finally(() => {
            this.isLoading = false;
            this.idSignatureView = false;

        });

    }*/

    showDataSecureBags() {
        console.log('442 allSecureBagGet ');
        allSecureBagGet({
            deliveryId: this.recordId
        }).then(result => {
            if (result && result.length > 0) {
                this.bagRecord = result.map(item => ({
                    ...item,
                    checkId: item.Shipment__r.Destination_Address_Name__r.BulkDelivery__c || false, // Auto-select for bulk deliveries
                    checkForBtn: !item.Shipment__r.Destination_Address_Name__r.BulkDelivery__c, // Disable image upload for bulk deliveries
                    isPhotoUploaded: true
                }));
                
                // Check if any record has BulkDelivery__c = true
                this.proceedWithoutPOD = this.bagRecord.some(
                    item => item.Shipment__r.Destination_Address_Name__r.BulkDelivery__c
                );

                if (this.proceedWithoutPOD) {
                    this.withBulkPOD = false;
                    this.showNextButton = true;
                    this.scanBag = false;
                    this.bulkDelivery = true;
                } else {
                    this.withBulkPOD = false;
                    this.showNextButton = true;
                    this.bulkDelivery = false;
                    
                }

                console.log('BulkDelivery detected: ', this.proceedWithoutPOD);
            }
            this.isLoading = false;
        }).catch(error => {
            console.error('Error fetching secure bags:', error);
            this.showToast('Error', 'Failed to load secure bags.', 'error');
            this.isLoading = false;
        }).finally(() => {
            this.isLoading = false;
            this.idSignatureView = false;
        });
        console.log('442 this.bagRecord  '+JSON.stringify(this.bagRecord));
    }

    checkedAllSNN(event) {
        if (this.proceedWithoutPOD) {
            this.isSelectAll = event.target.checked;

            // Iterate through the bagRecord list and update checkId
            for (let i = 0; i < this.bagRecord.length; i++) {
                this.bagRecord[i].checkId = this.isSelectAll;
            }
        } else {
            // Reset "Select All" checkbox to false if proceedWithoutPOD is not true
            event.target.checked = false;
            this.isSelectAll = false;
        }
    }

    /*handleBagSelectionChange(event) {
        const bagId = event.target.value;
        console.log(' bagId: ', bagId);

        const isChecked = event.target.checked;

        // Update the corresponding bag in the bagRecord array
        for (let i = 0; i < this.bagRecord.length; i++) {
            if (this.bagRecord[i].Id == bagId) {
                this.bagRecord[i].checkId = isChecked;
                break;
            }
        }

        // Optionally, update the "Select All" checkbox state
        this.isSelectAll = this.bagRecord.every(bag => bag.checkId);
        this.bagRecord = this.bagRecord.filter(bag => bag.checkId === true);
        console.log('checking after deselecting this.bagRecord.length: ',this.bagRecord.length);
    }*/

    /*working fine for 
    handleBagSelectionChange(event) {
        const bagId = event.target.value;
        const isChecked = event.target.checked;

        this.bagRecord = this.bagRecord.map(item =>
            item.Id === bagId ? { ...item, checkId: isChecked } : item
        );

        const selectedBags = this.bagRecord.filter(item => item.checkId);
        this.showNextButton = selectedBags.length > 0;
    }*/

    handleBagSelectionChange(event) {
        const bagId = event.target.value;
        const isChecked = event.target.checked;

        this.bagRecord = this.bagRecord.map(item =>
            item.Id === bagId ? { ...item, checkId: isChecked } : item
        );

        this.selectedBags = this.bagRecord.filter(item => item.checkId);
        this.showNextButton = this.selectedBags.length > 0;
    }
    

    /*
    handleBagSelectionChange(event) {
        const bagId = event.target.value;
        const isChecked = event.target.checked;

        // Find the bag being changed
        const changedBag = this.bagRecord.find(item => item.Id === bagId);

        if (!isChecked && changedBag) {
            this.bagRecord = this.bagRecord.map(item =>
                item.Shipping_Note_Number__c === changedBag.Shipping_Note_Number__c
                    ? { ...item, checkId: false }
                    : item
            );
        } else {
            // Otherwise, just update the single bag
            this.bagRecord = this.bagRecord.map(item =>
                item.Id === bagId ? { ...item, checkId: isChecked } : item
            );
        }

        // Update selected bags and Next button
        this.selectedBags = this.bagRecord.filter(item => item.checkId);
        this.showNextButton = this.selectedBags.length > 0;
    }
    */

    validateImageUpload() {
        if (!this.proceedWithoutPOD) {
            const invalidBags = this.bagRecord.filter(
                item => item.checkId && !item.imageUploaded
            );

            if (invalidBags.length > 0) {
                this.showToast(
                    'Error',
                    `Please upload images for all selected bags: ${invalidBags
                        .map(bag => bag.Secure_Packaging_Identifier__c)
                        .join(', ')}`,
                    'error'
                );
                return false;
            }
        }
        return true;
    }

    /*proceedWithSelection() {
        if (!this.validateImageUpload()) {
            return;
        }

        this.shippingNoteNumberDetails();
    }*/
@track showSBedit=false;
@track bagId=null;
@track shipId=null;
removeBag(event)
{
    this.showSBedit=true;
    const SbagId = event.currentTarget.dataset.id;
    let removedItem = this.bagRecord.find( item => item.Id === SbagId);
    console.log('Clicked Record Id:', SbagId);
    console.log('609 removedItem:', JSON.stringify(removedItem));
    if(removedItem!=null && removedItem!='')
    {
        this.shipId = removedItem.Shipment__c; 
        console.log('613 shipId:'+this.shipId);
        this.isLoading = false;
        // 2️⃣ remove the item
        this.bagRecord = this.bagRecord.filter( item => item.Id !== SbagId );        
        this.allBags=false;
        this.scanBag=false;
        this.bagId= SbagId;
        this.showSBedit=true;
    }   
    this.showSBedit=true;
}
handleSubmit(event)
{
    this.isLoading = true;
}
handleSuccess(event)
{
    this.showSBedit=false;
    this.bagId=null;
    this.allBags=true;
    this.scanBag=true;
    this.shipId=null;
    this.isLoading = false;
    // this.showDataSecureBags();
}
handleError(event)
{
    this.isLoading = false;
}

closeEditWindow(event)    
{
   this.showSBedit=false;
   this.bagId=null;
   this.shipId=null;
   this.allBags=true;
   this.scanBag=true; 
   this.isLoading = false;
}
    proceedWithSelection() {
        if (this.proceedWithoutPOD) {
            // Bulk delivery logic: Ensure at least one SNN is selected
            const selectedSNNs = this.bagRecord.filter(item => item.checkId);
            if (selectedSNNs.length === 0) {
                this.showToast('Error', 'Please select at least one Shipping Note Number.', 'error');
                return;
            }
            this.shippingNoteNumberDetails();
        } else {
            // Non-bulk delivery logic: Validate each selected SNN individually
            const selectedSNNs = this.bagRecord.filter(item => item.checkId);

            if (selectedSNNs.length === 0) {
                this.showToast('Error', 'Please select at least one Shipping Note Number.', 'error');
                return;
            }

            // Check each selected SNN for completeness
            for (let snn of selectedSNNs) {
                const bagsUnderSNN = this.bagRecord.filter(
                    bag => bag.Shipping_Note_Number__c === snn.Shipping_Note_Number__c
                );

                const incompleteBags = bagsUnderSNN.filter(bag => !bag.checkForBtn);

                if (incompleteBags.length > 0) {
                    this.showToast(
                        'Error',
                        `Please upload images for all secure bags under Shipping Note Number: ${snn.Shipping_Note_Number__c}. Missing bags: ${incompleteBags
                            .map(bag => bag.Secure_Packaging_Identifier__c)
                            .join(', ')}`,
                        'error'
                    );
                    return;
                }
            }
            // If all validations pass, proceed
            this.shippingNoteNumberDetails();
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

                this.currentSecureBags = result.get(barcodeValue);
                let checkFlagForBagAvailable = true;
                for (let i = 0; i < this.bagRecord.length; i++) {
                    if (this.bagRecord[i].Name == this.currentSecureBags.Name) {
                        checkFlagForBagAvailable = true;
                        break;
                    } else {
                        checkFlagForBagAvailable = false;
                    }
                }

                if (checkFlagForBagAvailable) {
                    if (this.bagArray.length > 0) {
                        const tmpArray = this.bagArray.filter(value => value.Secure_Bag__r.Id === this.currentSecureBags.Secure_Bag__r.Id);
                        if (tmpArray.length > 0) {
                            this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "Alert: ",
                                    message: "Secure Bag is already scanned",
                                    variant: "warning"
                                })
                            );

                        } else {
                            this.bagArray.push(this.currentSecureBags);
                            for (let i = 0; i < this.bagRecord.length; i++) {
                                if (this.bagRecord[i].Name == this.currentSecureBags.Name) {
                                    if (this.bagRecord[i].Name == this.currentSecureBags.Name) {
                                        this.bagRecord[i].checkId = true;
                                        this.bagRecord[i].checkForBtn = false;
                                        this.bagRecord[i].isPhotoUploaded = false;
                                    } else {
                                        this.bagRecord[i].checkForBtn = true;
                                        this.bagRecord[i].isPhotoUploaded = true;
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
                                this.bagRecord[i].checkForBtn = false;
                                this.bagRecord[i].isPhotoUploaded = false;
                            } else {
                                this.bagRecord[i].checkId = false;
                                this.bagRecord[i].checkForBtn = true;
                                this.bagRecord[i].isPhotoUploaded = true;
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
                    for (let i = 0; i < this.bagRecord.length; i++) {
                        if (this.bagRecord[i].checkId == true) {
                            this.bagRecord[i].checkForBtn = false;
                            this.bagRecord[i].isPhotoUploaded = false;
                        } else {
                            this.bagRecord[i].checkForBtn = true;
                            this.bagRecord[i].isPhotoUploaded = true;
                        }
                    }

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "warning",
                            message: " This bag is not associated with delivery",
                            variant: "warning"
                        })
                    );
                }

                this.scanBag = true;

            }).catch(error => {
                /*if (error) {
                    if (Array.isArray(error.body)) {
                        this.erorrmessage = error.body.map(e => e.message).join(', ');
                    } else if (typeof error.body.message === 'string') {
                        this.erorrmessage = error.body.message;
                    }

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Alerts: ",
                            message: JSON.stringify(error),
                            variant: "warning"
                        })
                    );
                }*/
								
				this.showToast('Error', 'Please Scan Valid Secure Bag', 'error');
                this.scanBag = true;
                this.allBags = true;
                this.isLoading = false;
                this.isLoad = false;
                /*setTimeout(function(){
                    window.location.reload();
                 }, 2000);*/
                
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

    fileUplaodChange(event) {
        this.isLoading = true;
        const file = event.target.files[0];
        let shipmentNoteNumber = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeImage(file)
                    .then((resizedImage) => {
                        this.uploadImage(resizedImage, shipmentNoteNumber);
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

    async uploadImage(resizedImage, shipmentNoteNumber) {
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await podUpload({
                fileData: resizedImage,
                shipmetnNoteNumber: shipmentNoteNumber
            }).then((result) => {
                if (result) {
                    this.shippngNoteNumberArray.push(result.Shipping_Note_Number__c);
                    this.isLoading = false;
                    
                    for (let i = 0; i < this.snnObjectArray.length; i++){
                        if(this.snnObjectArray[i].shippingNoteNumber==result.Shipping_Note_Number__c){
                            this.snnObjectArray[i].checkSNN = true;
                            this.snnObjectArray[i].podUploaded = false;
                        }else{
                            
                        }
                            
                    }
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: "POD Uploaded Successfully for " + result.Shipping_Note_Number__c,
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
                    ctx.fillText(`Latitude: ${SHIPMENT_TRACKING.Geocode__Latitude__s}`, 10, canvas.height - 30);
                    ctx.fillText(`Longitude: ${SHIPMENT_TRACKING.Geocode__Longitude__s}`, 10, canvas.height - 15);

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


    //Code for ReceiverId Photo Upload
    uploadIDPhoto(event) {
        this.isLoading = true;
        const file = event.target.files[0];
        if (file) {
            this.file = file;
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
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }

        for (let i = 0; i < this.bagRecord.length; i++) {
            if (this.bagRecord[i].checkId == true) {
                this.selectedbag.push(this.bagRecord[i]);
                this.selectedSelectedShipment.push(this.bagRecord[i].Shipment__r);
            }
        }

        await saveReceiverIdPhoto({
                shipList: this.selectedSelectedShipment,
                fileData: resizedImage,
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
                    ctx.fillText(`Latitude: ${SHIPMENT_TRACKING.Geocode__Latitude__s}`, 10, canvas.height - 30);
                    ctx.fillText(`Longitude: ${SHIPMENT_TRACKING.Geocode__Longitude__s}`, 10, canvas.height - 15);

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

    //Code for Secure Bag Photo Upload
    uploadSecureBagPhoto(event) {
        this.isLoading = true;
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
                this.isLoading = false;
                if(result){

                    for (let i = 0; i < this.bagRecord.length; i++){
                        if(this.bagRecord[i].Shipment__c==result.Shipment__c){
                            if(this.bagRecord[i].Secure_Packaging_Identifier__c==result.Secure_Packaging_Identifier__c){
                                this.bagRecord[i].checkId = true;
                                this.bagRecord[i].checkForBtn = true;
                                this.bagRecord[i].isPhotoUploaded = true;             //Remove this for disabling it after image uploaded successfully for non bulkdeliveries
                            }
                        }
                    }

                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Success",
                            message: "Secure Bag Photo Uploaded Successfully",
                            variant: "success"
                        })
                    );
                }else{
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "Error",
                            message: "Secure Bag Photo Not Uploaded",
                            variant: "error"
                        })
                    );
                }
            }).catch((error) => {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Alert",
                        message: "Error in uploading Secure Bag Photo",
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
                    console.log('In resizeSBImage this.username :'+this.username);
                    console.log('In resizeSBImage new Date().toLocaleString() :'+new Date().toLocaleString());
                    console.log('In resizeSBImage this.latitude :'+this.latitude);
                    console.log('In resizeSBImage this.longitude :'+this.longitude);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    ctx.font = '15px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
					ctx.fillText(`Username: ${this.username}`, 10, canvas.height - 60);
					ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, canvas.height - 45);
                    ctx.fillText(`Latitude: ${this.latitude}`, 10, canvas.height - 30);
                    ctx.fillText(`Longitude: ${this.longitude}`, 10, canvas.height - 15);


                    const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }

    validateSNNCompletion(shippingNoteNumber) {
        const bagsUnderSNN = this.bagRecord.filter(bag => bag.Shipping_Note_Number__c === shippingNoteNumber);

        const incompleteBags = bagsUnderSNN.filter(bag => !bag.checkForBtn);

        if (incompleteBags.length > 0) {
            this.showToast(
                'Warning',
                `Some secure bags under Shipping Note Number ${shippingNoteNumber} still require image uploads.`,
                'warning'
            );
        }
    }


    withBulkPODScreen(event){
        if(this.proceedWithoutPOD){
                this.allBags = false;
                this.scanBag = false;
                this.allSNN = false;
                this.withBulkPOD = false;
                this.idSignatureView = true;
                this.callingAnotherMethod();

            } else {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Error",
                        message: "This option available for Bulk POD only",
                        variant: "error"
                    })
                );
                
            }
    }

    
    /*shippingNoteNumberDetails(event) {

        const shippingNoteNameMap = {};


        for (const item of this.bagRecord) {
            const shippingNote = item.Shipping_Note_Number__c;
            const name = item;

            if (shippingNote in shippingNoteNameMap) {
                shippingNoteNameMap[shippingNote].push(name);
            } else {
                shippingNoteNameMap[shippingNote] = [name];
            }
        }

        let tmpShippingNoteNumber = [];
        console.log('for checking this.bagRecord.length : '+this.bagRecord.length);
        for (let i = 0; i < this.bagRecord.length; i++) {
            if (this.bagRecord[i].checkId == true) {
                tmpShippingNoteNumber.push(this.bagRecord[i].Shipping_Note_Number__c);
            }

        }
        console.log('checking  tmpShippingNoteNumber ',tmpShippingNoteNumber);

        const arrays = tmpShippingNoteNumber;
        this.shippingNoteNumberRecords = [...new Set(arrays)];

        let anotherStr = JSON.stringify(this.snnObjectMap);

        console.log('checking this.shippingNoteNumberRecords.length  ',this.shippingNoteNumberRecords.length);

        let tmpShippingNN = [];
        let commonSNNArray = [];
        for(let i=0;i<this.shippingNoteNumberRecords.length;i++){
            if(anotherStr!='{}' && anotherStr!='[]'){
                let tmpSNNRecord = this.snnObjectMap[this.shippingNoteNumberRecords[i]];
                if(tmpSNNRecord){
                    tmpShippingNN.push({ shippingNoteNumber:this.shippingNoteNumberRecords[i] ,checkSNN: true, podUploaded: true});
                }else{
                    tmpShippingNN.push({ shippingNoteNumber:this.shippingNoteNumberRecords[i] ,checkSNN: false, podUploaded: false});
                }                
            }else{
                commonSNNArray.push({ shippingNoteNumber:this.shippingNoteNumberRecords[i] ,checkSNN: false, podUploaded: false});
                const arraysSNN = commonSNNArray;
                this.snnObjectArray = [...new Set(arraysSNN)];
            }
                
        }

        let tmpSringiForAnother = JSON.stringify(tmpShippingNN);
        
        if(tmpSringiForAnother!='{}' && tmpSringiForAnother!='[]'){
			this.snnObjectArray = tmpShippingNN;
		}

        let proceedFlag = true;
        let shipingNoteNumberTodisplayError = [];
        let cntChecking = 0;
        for (let i = 0; i < this.shippingNoteNumberRecords.length; i++) {
            let tmpBagArray = shippingNoteNameMap[this.shippingNoteNumberRecords[i]];
            console.log('checking tmpBagArray.length : ',tmpBagArray.length);
            for (let j = 0; j < tmpBagArray.length; j++) {
                if (tmpBagArray[j].checkId == true) {
                    console.log('checking tmpBagArray[j].Shipping_Note_Number__c ',tmpBagArray[j].Shipping_Note_Number__c);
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
            }

        }

        if (shipingNoteNumberTodisplayError.length == 0) {
            
            if(this.proceedWithoutPOD){
                
                if(cntChecking>0){
                    this.allBags = false;
                    this.scanBag = false;
                    this.allSNN = false;
                    this.withBulkPOD = false;
                    this.idSignatureView = true;
                    this.callingAnotherMethod();
                } else {
                    this.allBags = true;
                    this.scanBag = true;
                    this.allSNN = false;
                    this.withBulkPOD = true;
                    this.idSignatureView = false;
                    this.showToast('Error', 'Please Select Shipments to proceed ', 'error');
                }
                

            } else {
                this.allBags = false;
                this.scanBag = false;
                this.allSNN = true;
                
            }
           
        } else {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: "Error",
                    message: "Please Scan all bags of shipping note number " + shipingNoteNumberTodisplayError,
                    variant: "error"
                })
            );
        }

    }*/

    /*worked fine for bulk delivery == true but having issue in bulk delivery == false
    shippingNoteNumberDetails(event) {
        const shippingNoteNameMap = {};
        for (const item of this.bagRecord) {
            const shippingNote = item.Shipping_Note_Number__c;
            if (!shippingNoteNameMap[shippingNote]) {
                shippingNoteNameMap[shippingNote] = [];
            }
            shippingNoteNameMap[shippingNote].push(item);
        }

        const tmpShippingNoteNumber = this.bagRecord
            .filter(item => item.checkId)
            .map(item => item.Shipping_Note_Number__c);

        this.shippingNoteNumberRecords = [...new Set(tmpShippingNoteNumber)];

        const tmpShippingNN = this.shippingNoteNumberRecords.map(note => {
            const isPresentInMap = !!this.snnObjectMap[note];
            return {
                shippingNoteNumber: note,
                checkSNN: isPresentInMap,
                podUploaded: isPresentInMap
            };
        });

        this.snnObjectArray = tmpShippingNN;

        let shipingNoteNumberTodisplayError = [];

        for (const note of this.shippingNoteNumberRecords) {
            const tmpBagArray = shippingNoteNameMap[note];
            const allChecked = tmpBagArray.every(bag => bag.checkId);
            if (!allChecked) {
                shipingNoteNumberTodisplayError.push(note);
            }
        }

        if (this.shippingNoteNumberRecords.length === 0) {
            // Ensure at least one Shipping Note Number is selected
            this.showToast(
                'Error',
                'Please select at least one Shipping Note Number to proceed.',
                'error'
            );
            return;
        }

        if (shipingNoteNumberTodisplayError.length === 0) {
            if (this.proceedWithoutPOD) {
                // Bulk delivery flow
                this.allBags = false;
                this.scanBag = false;
                this.allSNN = false;
                this.idSignatureView = true;
                this.callingAnotherMethod();
            } else {
                // Existing flow
                this.allBags = false;
                this.scanBag = false;
                this.allSNN = true;
            }
        } else {
            this.showToast(
                'Error',
                `Please scan all bags of shipping note number ${shipingNoteNumberTodisplayError.join(', ')}`,
                'error'
            );
        }
    }*/

    shippingNoteNumberDetails(event) {
    const shippingNoteNameMap = {};
    for (const item of this.bagRecord) {
        const shippingNote = item.Shipping_Note_Number__c;
        if (!shippingNoteNameMap[shippingNote]) {
            shippingNoteNameMap[shippingNote] = [];
        }
        shippingNoteNameMap[shippingNote].push(item);
    }

    const tmpShippingNoteNumber = this.bagRecord
        .filter(item => item.checkId)
        .map(item => item.Shipping_Note_Number__c);

    this.shippingNoteNumberRecords = [...new Set(tmpShippingNoteNumber)];

    const tmpShippingNN = this.shippingNoteNumberRecords.map(note => {
        const isPresentInMap = !!this.snnObjectMap[note];
        return {
            shippingNoteNumber: note,
            checkSNN: isPresentInMap,
            podUploaded: isPresentInMap
        };
    });

    this.snnObjectArray = tmpShippingNN;

    let shipingNoteNumberTodisplayError = [];

    for (const note of this.shippingNoteNumberRecords) {
        const tmpBagArray = shippingNoteNameMap[note];
        const allChecked = tmpBagArray.every(bag => bag.checkId);
        if (!allChecked) {
            shipingNoteNumberTodisplayError.push(note);
        }
    }

    if (this.shippingNoteNumberRecords.length === 0) {
        // Ensure at least one Shipping Note Number is selected
        this.showToast(
            'Error',
            'Please select at least one Shipping Note Number to proceed.',
            'error'
        );
        return;
    }

    if (this.proceedWithoutPOD) {
        if (shipingNoteNumberTodisplayError.length === 0) {
            // Bulk delivery flow
            this.allBags = false;
            this.scanBag = false;
            this.allSNN = false;
            this.idSignatureView = true;
            this.bulkDelivery = false;
            this.callingAnotherMethod();
        } else {
            this.showToast(
                'Error',
                `Please scan all bags of shipping note number ${shipingNoteNumberTodisplayError.join(', ')}`,
                'error'
            );
        }
    } else {
        // Non-bulk delivery flow
        if (shipingNoteNumberTodisplayError.length === 0) {
            this.allBags = false;
            this.scanBag = false;
            this.allSNN = true;
            this.bulkDelivery = false;
        } else {
            this.showToast(
                'Error',
                `Please scan all bags of shipping note number ${shipingNoteNumberTodisplayError.join(', ')}`,
                'error'
            );
        }
    }
}
    

    getSelectedName(event) {
        const selectedRows = event.detail.selectedRows;
        this.selectedbag = selectedRows;
        console.log("Selected Record ", this.selectedbag);
    }

    fileDetails(event) {

        let tmpShippingNoteNumber = [];
        for (let i = 0; i < this.bagRecord.length; i++) {
            if (this.bagRecord[i].checkId == true) {
                tmpShippingNoteNumber.push(this.bagRecord[i].Shipping_Note_Number__c);
            }
        }

        const arrays = tmpShippingNoteNumber;
        const uniqueArrayShipmentNoteNumberArray = [...new Set(arrays)];
        let areEqual = uniqueArrayShipmentNoteNumberArray.every(item => this.shippngNoteNumberArray.includes(item));

        if (areEqual) {
            let tempRecord = [];
            for (let i = 0; i < this.bagRecord.length; i++) {
                let obj = new Object(this.bagRecord[i]);
                if (this.bagRecord[i].checkId == true) {
                    this.selectedbag.push(this.bagRecord[i]);
                }
            }
            if (this.selectedbag && this.selectedbag.length > 0) {
                tempRecord = [...this.selectedbag];
            }

            if (tempRecord.length === 0) {
                this.dispatchEvent(
                    new ShowToastEvent({
                        title: "Error",
                        message: "Something is Missing",
                        variant: "error"
                    })
                );
            } else {
                this.isLoading = true;
                this.idSignatureView = true;
                //this.shipmentView = false;
                this.isLoading = false;
                this.allBags = false;
                this.scanBag = false;
                this.allSNN = false;
                this.withBulkPOD = false;
                this.bulkDelivery = false;
                this.callingAnotherMethod();
            }
        } else {
            const uncommonElements = uniqueArrayShipmentNoteNumberArray.filter(item => !this.shippngNoteNumberArray.includes(item));
            this.showToast('Error', 'Please upload POD for ' + uncommonElements, 'error');

        }



    }

    callingAnotherMethod() {
        this.isLoading = true;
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

            console.log('final bagRecords.length : ',tempRecord.length);
            //alert('final bagRecords to be updated : '+tempRecord.length);
            if(tempRecord.length > 0){
                

            /*
            let tempRecord = [...(this.selectedbag || [])];

            console.log('final bagRecords.length : ', tempRecord.length);
            //alert('final bagRecords to be updated : ' + tempRecord.length);

            if (tempRecord.length === 0) {
                this.showToast('Error', 'Bags Data is missing', 'error');
                this.isLoading = false;
                this.isLoad = false;
                return;
            }

            // ✅ Restrict by Deliveries, not Bags
            const uniqueDeliveries = new Set(
                tempRecord
                    .filter(item => item.Shipment__c) // safeguard
                    .map(item => item.Shipment__r.Destination_Address_Name__c) // or item.Shipment__r.Delivery__c if you have a delivery lookup
            );

            if (uniqueDeliveries.size > 40) {
                this.showToast('Error', 'You can only process 40 deliveries at a time.', 'error');
                this.isLoading = false;
                this.isLoad = false;
                return;
            }
            */
                insertUpdateRecord({
                    trackingRecord: SHIPMENT_TRACKING,
                    secureBagList: tempRecord
                }).then(recordData => {
                    this.trackingInsert = recordData;
                    //alert('calling saveSign method');
                    this.callingSaveSignMethod();

                }).catch(erorr => {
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
                    this.isLoading = false;
                    this.idSignatureView = false;
                    //this.shipmentView = true;
        
                }).finally(() => {
                    this.isLoading = false;
                });
            } else {
                this.showToast('Error', 'Bags Data is missing', 'error');
                this.isLoading = false;
                this.isLoad = false;
            }

        }else{
            this.showToast('Error', 'Upload Receiver Id', 'error');
            this.isLoading = false;
            this.isLoad = false;
        }
        
    }

    goBack(event){
        this.allSNN = false;
        this.scanBag= true;
        this.allBags = true;
        var objectArray = this.snnObjectArray;
        
        for (let i = 0; i < objectArray.length; i++) {
            var tmpSNN = objectArray[i];
            this.snnObjectMap[tmpSNN.shippingNoteNumber] = tmpSNN.checkSNN;
        }
          
    }


    callingSaveSignMethod() {
        var convertedDataURI = this.signaturePad.toDataURL().replace(/^data:image\/(png|jpg);base64,/, "");
        /*alert('signature data : '+convertedDataURI);
        alert('signature this.recordId : '+this.recordId);
        alert('signature DELIVERY : '+DELIVERY);
        alert('signature this.trackingInsert : '+this.trackingInsert);
        alert('signature this.isOTPVerified : '+this.isOTPVerified);*/
        saveSign({
            strSignElement: convertedDataURI,
            recId: this.recordId,
            deliveryData: DELIVERY,
            trackingList: this.trackingInsert,
            isOTPVerifiedInClass : this.isOTPVerified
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

    }


    fileuploaddone(event) {
        
        const uploadedFiles = event.detail.files;
        let uploadedFileNames = '';

        for (let i = 0; i < uploadedFiles.length; i++) {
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

    // added by Imran
    //fileuploaddone(event) {
    /*PODfileuploaddone(event) {
        console.log('Pod File Upload');
        const uploadedFiles = event.detail.files;
        let uploadedFileNames = '';

        for (let i = 0; i < uploadedFiles.length; i++) {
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

    SNfileuploaddone(event) {
        console.log('SN File Update');
        console.log('SN File shipmentId :' + this.shipmentId);
        const uploadedFiles = event.detail.files;
        let uploadedFileNames = '';

        for (let i = 0; i < uploadedFiles.length; i++) {
            uploadedFileNames += uploadedFiles[i].name + ', ';
        }

        if (uploadedFiles.length > 0) {
            let tempRecord = [];
            this.selectedbag.forEach((item, index) => {
                tempRecord.push(item);
            });

            //alert('this.shipmentId in SNfileuploaddone '+this.shipmentId);

            saveSNPhoto({
                shipId: this.shipmentId,
                contentDocId: uploadedFiles[0].documentId,
                secureBagList: tempRecord
            }).then(result => {
                console.log('<-------  RecieverIDPhoto Update Successfully --------->');

            }).catch(erorr => {
                console.log("----- Error ------", erorr);
            }).finally(() => {});
        }


        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: uploadedFiles.length + ' Files uploaded Successfully: ' + uploadedFileNames,
                variant: 'success',
            }),
        );

    }

    IDfileuploaddone(event) {
        console.log('ID Update');
        console.log('SN File shipmentId :' + this.shipmentId);
        const uploadedFiles = event.detail.files;
        console.log('1122. File path:' + uploadedFiles[0].Name);
        console.log('1122:. documentId :' + uploadedFiles[0].documentId);
        let uploadedFileNames = '';

        for (let i = 0; i < uploadedFiles.length; i++) {
            uploadedFileNames += uploadedFiles[i].name + ', ';
        }

        if (uploadedFiles.length > 0) {
            let tempRecord = [];
            this.selectedbag.forEach((item, index) => {
                tempRecord.push(item);
            });

            //alert('this.shipmentId in SNfileuploaddone '+this.shipmentId);

            saveIdPhoto({
                shipId: this.shipmentId,
                contentDocId: uploadedFiles[0].documentId,
                secureBagList: tempRecord
            }).then(result => {
                console.log('<-------  DocketPhoto Update Successfully --------->');

            }).catch(erorr => {
                console.log("----- Error ------", erorr);
            }).finally(() => {});
        }


        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: uploadedFiles.length + ' Files uploaded Successfully: ' + uploadedFileNames,
                variant: 'success',
            }),
        );

    }*/


    get isNonBulkDelivery() {
        return !this.proceedWithoutPOD;
    }
    

}