import { LightningElement, track, wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

import { getBarcodeScanner } from 'lightning/mobileCapabilities';
import SHIPMENT_TRACKING from '@salesforce/schema/Shipment_Tracking__c';
import { refreshApex } from '@salesforce/apex'
import FORM_FACTOR from '@salesforce/client/formFactor';
import bagBySecureBagId from "@salesforce/apex/TMS_DeliveryListView.bagBySecureBagId";
import getAcceptedDeliveries from "@salesforce/apex/TMS_DeliveryListView.getAcceptedDeliveries";
import getSB_ByDelivery from "@salesforce/apex/TMS_DeliveryListView.getSB_ByDelivery";
import getShipments from '@salesforce/apex/TMS_DeliveryListView.getShipments';
import saveReceiverIdPhoto from '@salesforce/apex/TMS_DeliveryListView.saveReceiverIdPhoto';
import saveDeliveryLinesPhoto from '@salesforce/apex/TMS_DeliveryListView.saveDeliveryLinesPhoto';

import completeDeliveries from '@salesforce/apex/TMS_DeliveryListView.completeDeliveries';
import resendOtp from '@salesforce/apex/TMS_DeliveryListView.resendOtp';

import updateContactDetails from '@salesforce/apex/TMS_DeliveryListView.updateContactDetails';
import saveSBImage from '@salesforce/apex/TMS_DeliveryListView.saveSBImage';

//Added By Rafi Khan for recieverId Photo watermark
import getUserInfo from '@salesforce/apex/TMS_DeliveryListView.getUserInfo';

export default class AcceptedDeliveries extends NavigationMixin(LightningElement) {

@track delList;
 @track deliveriesByAddress = {};
rows = []; 
@track showMain = true;
@track showsub1 = false;
@track showSingleDelivery=false;
@track isLoading=false;
@track showOtpWisnow=false;
@track verifyDisabled = false;
@track showShipments=false;
@track allSelect = true;
@track showsecureBagsWindow = false;
@track confirmWindow =false;
@track currentUSerName='testing User name';
@track selectedAddress;
@track selectedDeliveries;
@track totalSecureBags;
@track sbList;
@track sbListWithReasons;
shipmentReasonMap = {};
@track designation=null;

@track allowSkipOtp = false;

allrows = [];

//Added By rafi for receiverId Photo Watermark
@wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }
//upto here

allselectedDeliveries;
    canvas;
    ctx;
    isDrawing = false;

@track selectedSingleDelivery;

@track delShipments;
    @track v1=null;
    @track v2=null;
    @track v3=null;
    @track v4=null;
acceptedFormats = '.jpg,.jpeg,.png,.pdf';

handleSearch(event) {

        let searchKey = event.target.value.toLowerCase();
        this.rows = this.allrows.filter(row =>
            row.addressName &&
            row.addressName.toLowerCase().includes(searchKey)
        );
    }
handleSearchDelivery(event)
{
    let searchKey = event.target.value.toLowerCase();
        this.selectedDeliveries = this.allselectedDeliveries.filter(row =>
            row.Name &&
            row.Name.toLowerCase().includes(searchKey)
        );
}
maskMobile(mobile) {
    if (!mobile) return '';

    const digits = mobile.toString().replace(/\D/g, '');
    if (digits.length <= 4) return digits;

    return 'XXXXXX' + digits.slice(-4);
}



get reasonOptions() {
        return [
		{ label: 'Customer Refused', value: 'Customer Refused' },
		{ label: 'Package Damaged', value: 'Package Damaged' },
		{ label: 'Shipment Mismatch', value: 'Shipment Mismatch' },
		{ label: 'Operational Issue', value: 'Operational Issue' },
		{ label: 'Other', value: 'Other' },
		{ label: 'Consignee address not accessible', value: 'Consignee address not accessible'},
		{ label: 'Consignee authorised person not available', value: 'Consignee authorised person not available'},
		{ label: 'Consignee premises closed', value: 'Consignee premises closed'},
		{ label: 'Consignee shifted to another address', value: 'Consignee shifted to another address'},
		{ label: 'Consignment held as per instructions of statutory authorities', value: 'Consignment held as per instructions of statutory authorities'},
		{ label: 'Consignment held at BVC office as per shipper instructions', value: 'Consignment held at BVC office as per shipper instructions'},
		{ label: 'Consignment partially received', value: 'Consignment partially received'},
		{ label: 'Consignment received in damage condition', value: 'Consignment received in damage condition'},
		{ label: 'Credit Issues', value: 'Credit Issues'},
		{ label: 'Customer refused Delivery', value: 'Customer refused Delivery'},
		{ label: 'Delivery could not be made due to natural disasters', value: 'Delivery could not be made due to natural disasters'},
		{ label: 'Load received late due to flight delay, scheduled for next day trip', value: 'Load received late due to flight delay, scheduled for next day trip'},
		{ label: 'Market Holiday', value: 'Market Holiday'},
		{ label: 'Network Trip schedule for other day', value: 'Network Trip schedule for other day'},
		{ label: 'Non-Serviceable Location', value: 'Non-Serviceable Location'},
		{ label: 'Political disturbance', value: 'Political disturbance'},
		{ label: 'Trip rescheduled', value: 'Trip rescheduled'}
        ];
    }
    showmodal=false;
singleShipId;
editContactAttempts=0;
editContact(event)
{
    if(this.editContactAttempts>=3)
    {
        this.showToast("error", "3 Attempts Completed for Contact Change.", "error");
    }else
    {
        console.log('503 SIngle Delivery :'+JSON.stringify(this.selectedSingleDelivery));    
        let delLines = this.selectedSingleDelivery.Delivery_Lines__r;
        console.log('503  delLines :'+JSON.stringify(delLines));
        if(delLines!=null)
        {
            console.log('503  delLines :'+JSON.stringify(delLines[0]));
            console.log('503  delLines[0].Shipment__c :'+delLines[0].Shipment__c);
            if(delLines[0].Shipment__c!=null)
            {
                this.singleShipId = delLines[0].Shipment__c;
                this.showmodal=true;
            }
        }
    }
}
handleSubmit(event)
{
    console.log('1000000');
    console.log('singleShipId :'+this.singleShipId);
    this.isLoading = true;
    
}
handleError(event) {
    console.error('106666 Record save error:', event.detail);
    this.showmodal=false;
    this.isLoading = true;
    console.error('4545 Record save error:', event.detail);
    // Optional: show toast also
    this.dispatchEvent(
        new ShowToastEvent({
            title: 'Error',
            message: event.detail.message || 'Unable to save the record',
            variant: 'error'
        })
    );
}
handleSuccess(event)
{
    this.editContactAttempts++;
    console.log('140 editContactAttempts :'+this.editContactAttempts);
    this.showmodal=false;
    this.isLoading=false;
    console.log('10555555555');
    console.log('10555555555 AAAAAA');
    updateContactDetails({
        shipId:this.singleShipId,
        DelId : this.selectedSingleDelivery.Id
        }).then(res=>{
                console.log('1366 Res :'+JSON.stringify(res));
                if(res!=null)
                {
                    this.selectedSingleDelivery.Consignee_Contact_Person__c = res.Consignee_Contact_Person__c;
                    this.selectedSingleDelivery.Consignee_Contact__c = res.Consignee_Contact__c;
                    this.selectedSingleDelivery.maskedContact = this.maskMobile(res.Consignee_Contact__c);
                    this.selectedSingleDelivery.OTP__c = res.OTP__c;
                    this.selectedSingleDelivery.Consignee_Email__c = res.Consignee_Email__c;                     
                    console.log('FINALLLLLL');
                    this.dispatchEvent(
                        new ShowToastEvent({
                            title: "success",
                            message: 'Contact changed and OTP sent successfully',
                            variant: "success"
                        }) );         
                }
                else
                {
                    this.isLoading=false;
                    this.showmodal=false;
                    this.dispatchEvent(
                                new ShowToastEvent({
                                    title: "error",
                                    message: JSON.stringify(res),
                                    variant: "error"
                                }) );
                }

        }).catch(err=>{
                this.isLoading = false;
                this.showmodal=false;
                this.showmodal=false;
        });    
}
closeModal(event)
{
   this.showmodal=false; 
}

@track step = 1;
@track wizardState = {
    currentStep: 1,
    selectedDeliveries: {},
    selectedAddress: {},
    selectedSingleDelivery: {},
    delShipments :{},
    allSecureBagsToShow:{},
    sbList :{}
};

/*
handleSubmit() {
    // ... save your data to Salesforce ...
    sessionStorage.removeItem('myWizardState'); // Resets wizard for next time
}*/

pageToOpen(wizardState)
{
    let step = wizardState.currentStep;
    console.log('211===> step :'+step);
    switch (step) {
        case 1:
            console.log('ONE');
            // this.handleSubmit();
            this.showMain=true;
            this.showsub1 = false;
            this.showSingleDelivery = false;
            this.showOtpWisnow = false;
            this.showShipments = false;
            this.showsecureBagsWindow = false;
            this.confirmWindow = false;
            break;

        case 2:
            console.log('TWO');
            this.showMain=false;
            this.showsub1 = true;
            this.showSingleDelivery = false;
            this.showOtpWisnow = false;
            this.showShipments = false;
            this.showsecureBagsWindow = false;
            this.confirmWindow = false;
            this.selectedDeliveries = wizardState.selectedDeliveries;
            this.selectedAddress = wizardState.selectedAddress;
            break;

        case 3:
            console.log('THREE');
            this.showMain=false;
            this.showsub1 = false;
            this.showSingleDelivery = true;
            this.showOtpWisnow = false;
            this.showShipments = false;
            this.showsecureBagsWindow = false;
            this.confirmWindow = false;
            this.selectedDeliveries = wizardState.selectedDeliveries;
            this.selectedAddress = wizardState.selectedAddress;
            this.selectedSingleDelivery = wizardState.selectedSingleDelivery;
            this.allSecureBagsToShow = wizardState.allSecureBagsToShow;
            break;
        case 4:
            console.log('FOUR');
            this.showMain=false;
            this.showsub1 = false;
            this.showSingleDelivery = false;
            this.showOtpWisnow = true;
            this.showShipments = false;
            this.showsecureBagsWindow = false;
            this.confirmWindow = false;
            this.selectedDeliveries = wizardState.selectedDeliveries;
            this.selectedAddress = wizardState.selectedAddress;
            this.selectedSingleDelivery = wizardState.selectedSingleDelivery;
            this.allSecureBagsToShow = wizardState.allSecureBagsToShow;            
            break;
        case 5:
            console.log('FIVE');
            this.showMain=false;
            this.showsub1 = false;
            this.showSingleDelivery = false;
            this.showOtpWisnow = false;
            this.showShipments = true;
            this.showsecureBagsWindow = false;
            this.confirmWindow = false;
            this.selectedDeliveries = wizardState.selectedDeliveries;
            this.selectedAddress = wizardState.selectedAddress;
            this.selectedSingleDelivery = wizardState.selectedSingleDelivery;
            this.allSecureBagsToShow = wizardState.allSecureBagsToShow;  
            this.delShipments = wizardState.delShipments;            
            break; 

            case 6:
            console.log('SIX');
            this.showMain=false;
            this.showsub1 = false;
            this.showSingleDelivery = false;
            this.showOtpWisnow = false;
            this.showShipments = false;
            this.showsecureBagsWindow = true;
            this.confirmWindow = false;
            this.selectedDeliveries = wizardState.selectedDeliveries;
            this.selectedAddress = wizardState.selectedAddress;
            this.selectedSingleDelivery = wizardState.selectedSingleDelivery;
            this.allSecureBagsToShow = wizardState.allSecureBagsToShow;  
            this.delShipments = wizardState.delShipments; 
            this.sbList = wizardState.sbList;            
            break;  

            case 7:
            console.log('SEVEN');
            this.showMain=false;
            this.showsub1 = false;
            this.showSingleDelivery = false;
            this.showOtpWisnow = false;
            this.showShipments = false;
            this.showsecureBagsWindow = false;
            this.confirmWindow = true;
            this.selectedDeliveries = wizardState.selectedDeliveries;
            this.selectedAddress = wizardState.selectedAddress;
            this.selectedSingleDelivery = wizardState.selectedSingleDelivery;
            this.allSecureBagsToShow = wizardState.allSecureBagsToShow;  
            this.delShipments = wizardState.delShipments; 
            this.sbList = wizardState.sbList;            
            break;            
        default:
            console.log('DEFAULT');
    }
}

connectedCallback() {
    console.log('00000000000');
    console.log('FORM_FACTOR :'+FORM_FACTOR);
     console.log('changed - 66');

    // const saved = sessionStorage.getItem('currentStep');
    // this.step = saved ? parseInt(saved, 10) : 1;
    /*
    const saved1 = sessionStorage.getItem('myWizardState');
    console.log('261 step :'+JSON.stringify(saved1));
    if(saved1)
    {
        this.wizardState = JSON.parse(saved1);
        console.log('264 Step :'+this.wizardState.currentStep);
        this.pageToOpen(this.wizardState)
        sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
    }
   // this.pageToOpen(this.step);
     this.handleSubmit();
     if(FORM_FACTOR=='Large')
     {
         console.log('Large');
     }
     if(FORM_FACTOR=='Small')
     {
         console.log('Small');
     } 
    */

    //Added By Rafi Khan for session storage
    // Restore wizard if reload
    this.restoreWizardState();

    if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => {
                this.latitude = position.coords.latitude;
                this.longitude = position.coords.longitude;
                console.log('In connectedCallback this.latitude'+this.latitude);
                console.log('In connectedCallback this.longitude'+this.longitude);
            });
        }


    getAcceptedDeliveries().then(res=>{
        if(res!=null)
        {
            this.groupDeliverisByAddress(res);
        }
    }).then(err=>{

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
scanBags(event)
{
    this.beginScanning();

            if (this.barcodeScanner.isAvailable()) {
            this.barcodeScanner.beginCapture(this.scanningOptions).then((result) => {
                let secureBagID = result.value;
                if (secureBagID != null && secureBagID != '') {
                   // window.alert('1044444 secureBagID :'+secureBagID);
                    const sbRow = this.sbList.find(sb => sb.Secure_Packaging_Identifier__c === secureBagID);
                    if (sbRow) {
                        sbRow.isChecked = true;
                        this.sbList = [...this.sbList];
                        this.showToast("Success", secureBagID+" Scanned Successfully.", "success");
                    }
                    else
                    {
                        this.showToast("Error",'Scanned Bag '+ secureBagID+" Not Found in the Delivery List.", "error");
                    }
                    // force reactivity
                    
                    this.barcodeScanner.endCapture();
                   // this.fetchSecureBagByID(secureBagID);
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

            });

        } else {
            this.showToast("Information", "Scanner not available or turned off.", "information");

        }

}

    fetchSecureBagByID(barcodeValue) {

        if (barcodeValue != null) {
            bagBySecureBagId({
                bagId: barcodeValue
            }).then(data => {
                console.log('data :'+JSON.stringify(data));
            }).catch(err=>{

            });
        }
    }
handleSBUploadClick(event) {
    console.log('315');    
        const sbId = event.target.dataset.id;
        this.openFilePicker(sbId);
     console.log('316');
    }
/* =================== FILE COMPRESS ================== */
openFilePicker(sbId) {
    console.log('323');
        const input = document.createElement('input');
        console.log('323 :'+JSON.stringify(input));
        input.type = 'file';
        input.accept = 'image/jpeg,image/png,application/pdf,.doc,.docx';

        input.onchange = async () => {
            try {
                const file = input.files[0];
                if (!file) return;

                let base64Data;

                // IMAGE → resize + compress
                if (file.type.startsWith('image/')) {
                    const resizedImage = await this.resizeImage(file);
                    base64Data = resizedImage.split(',')[1];
                }
                // PDF / DOC → upload as-is
                else {
                    base64Data = await this.readFileAsBase64(file);
                }
                this.isLoading=true;
                await saveSBImage({
                    base64Data: base64Data,
                    fileName: file.name,
                    linkedId: sbId
                });

                const sbRow = this.sbList.find(sb => sb.Id === sbId);
                console.log('165 sbRow:', JSON.stringify(sbRow));
                if (sbRow) {
                    sbRow.isisFileUploaded = true;
                   // sbRow.isChecked = true; // need to comment while deployment
                }
                // force reactivity
                this.sbList = [...this.sbList];

                this.showToast( 'Success',  `File "${file.name}" uploaded successfully`, 'success' );
                this.isLoading = false;

            } catch (error) {
                console.error(error);
                this.showToast( 'Error', 'File upload failed', 'error' );
                this.isLoading = false;
            }
        };
        input.click();
    }

    /* ========= IMAGE RESIZE + COMPRESS ========= */
    resizeImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => {
                const img = new Image();

                img.onload = () => {
                    const maxWidth = 800;
                    let { width, height } = img;

                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    /*
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    // Watermark
                    ctx.font = '14px Arial';
                    ctx.fillStyle = 'rgba(255,255,255,0.85)';
                    ctx.textBaseline = 'bottom';

                    let y = canvas.height - 10;
                    ctx.fillText(`User: ${this.username}`, 10, y);
                    y -= 18;
                    ctx.fillText(`Date: ${new Date().toLocaleString()}`, 10, y);
                    y -= 18;
                    ctx.fillText(`Lat: ${this.latitude}`, 10, y);
                    y -= 18;
                    ctx.fillText(`Lng: ${this.longitude}`, 10, y);
                    */
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    ctx.font = '15px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
					ctx.fillText(`Username: ${this.username}`, 10, canvas.height - 60);
					ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, canvas.height - 45);
                    ctx.fillText(`Latitude: ${this.latitude}`, 10, canvas.height - 30);
                    ctx.fillText(`Longitude: ${this.longitude}`, 10, canvas.height - 15);


                    const compressed =
                        canvas.toDataURL('image/jpeg', 0.7);
                    resolve(compressed);
                };

                img.onerror = () => reject('Invalid image');
                img.src = reader.result;
            };

            reader.onerror = () => reject('File read error');
            reader.readAsDataURL(file);
        });
    }

    /* ========= READ PDF / DOC ========= */
    readFileAsBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                resolve(reader.result.split(',')[1]);
            };
            reader.onerror = () => reject('File read error');
            reader.readAsDataURL(file);
        });
    }
/* ====================================================================================== */
proceeds2(event)
{
    console.log('Proceeds 2');
    let isAllFinish = false;
    for(let i=0;i<this.sbList.length;i++)
    {
        if((this.sbList[i].isisFileUploaded == false ||this.sbList[i].isChecked == false))
        {
            isAllFinish =true;
        }
    }
    if(isAllFinish)
    {
        this.showToast('error',' You not Finished Scanning or File Upload','error'); 
    }
    else
    {
        this.confirmWindow = true;
        this.showsecureBagsWindow = false;
            this.sbList = this.sbList.filter(
            (sb, index, arr) =>
                index === arr.findIndex(x => x.Shipment__c === sb.Shipment__c)
        );
        /*
        const saved = sessionStorage.getItem('myWizardState');
        if (saved) {
            this.wizardState = JSON.parse(saved);
            this.wizardState.currentStep = 7;
             this.wizardState.sbList = this.sbList;
            sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
        }*/


        //Added By Rafi Khan for screen lock
        this.saveWizardState(7);

    }
}
proceeds1(event)
{
    console.log('799999999999');
    console.log('799999999999 this.delShipments : '+JSON.stringify(this.delShipments));
    let temp=false;
    let haveSelected = false;
    for(let i=0;i<this.delShipments.length;i++)
        {
            if(this.delShipments[i].showReason == true && this.delShipments[i].reason=='none')
            {
                temp=true;
            }
            if(this.delShipments[i].showReason == false)
            {
                haveSelected=true;
            }
        }
        if(temp==true)
        {
            this.showToast('error','choose reasons and Proceeds','error'); 
        }
        else
        {
            /*
            if(haveSelected == false)
            {
                this.showToast('error','choose atleast 1','error'); 
            }
            else
            { */
                temp=false;
                haveSelected = false;
                let unselectedShipments = [];
                    for(let i=0;i<this.delShipments.length;i++)
                    {
                        if(this.delShipments[i].selected==true)
                        {
                            temp=true; console.log('161 SecureBags__r'+JSON.stringify(this.delShipments[i].SecureBags__r))
                            this.sbList = this.sbList
                            ? [...this.sbList, ...this.delShipments[i].SecureBags__r]
                            : [...this.delShipments[i].SecureBags__r];
                            console.log('165 sbList'+JSON.stringify(this.sbList));
                        }
                        else{
                                unselectedShipments.push(this.delShipments[i]);
                                console.log('238 unselectedShipments :'+JSON.stringify(unselectedShipments));
                        }

                    } console.log('241 unselectedShipments :'+JSON.stringify(unselectedShipments));

                    unselectedShipments.forEach(item => {
                        if (item.Id && item.reason) {
                            this.shipmentReasonMap[item.Id] = item.reason;
                        }
                    });

                    console.log('shipmentReasonMap:', this.shipmentReasonMap);

                   //  this.sbListWithReasons = JSON.stringify(unselectedShipments);
                    if(this.sbList!=null)
                    {
                        for(let x=0;x<this.sbList.length;x++)
                        {
                            /*
                            this.sbList[x].isChecked = false;
                            this.sbList[x].isisFileUploaded = false;
                            this.sbList[x].isisFileUploadedsb = false; */
                            this.sbList[x].isChecked = this.isBulkDeliveryAddress;
                            this.sbList[x].isisFileUploaded = this.isBulkDeliveryAddress;
                           // this.sbList[x].isisFileUploadedsb = false;
                            this.sbList[x].isisFileUploadedsb = this.isBulkDeliveryAddress;
                        }
                        this.showsecureBagsWindow=true;
                        this.showShipments = false;  
                        /*
                        const saved = sessionStorage.getItem('myWizardState');
                        if (saved) {
                            this.wizardState = JSON.parse(saved);
                            this.wizardState.currentStep = 6;
                            this.wizardState.sbList = this.sbList;
                        sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
                        }*/

                        //Added By Rafi Khan for screen lock
                        this.saveWizardState(6);

                    }
           // }
            if(this.shipmentReasonMap!=null && this.sbList==null)
            {
                console.log('401 shipmentReasonMap :'+JSON.stringify(this.shipmentReasonMap));
                this.completeDeliveryWithReason();
            }
        }
}

completeDeliveryWithReason()
{
    this.isLoading=true;
        completeDeliveries({
            shipmentsMap : this.shipmentReasonMap
            }).then(res=>{
            console.log('res :'+JSON.stringify(res));
            
            if(res=='success')
            {
                this.isLoading=false;
                this.showToast('success', 'Success.', 'success');
                sessionStorage.removeItem('myWizardState');
                window.location.reload(); 
            }
            else
            {
                this.isLoading=false;
                this.showToast('Error', res, 'error');
            }
                       
        }).catch(err=>{
            this.isLoading=false;
        });
}

handleChange(event) {
        let selectedReason = event.detail.value;
        console.log('82 selectedReason :'+selectedReason);
        const id = event.target.dataset.id;
        for(let i=0;i<this.delShipments.length;i++)
        {
            if(this.delShipments[i].Id == id)
            {
                this.delShipments[i].reason = selectedReason;
            }
        }
        /*
        this.delShipments = this.delShipments.map(row =>
            row.Id === id ? { ...row, reason: val, showReason: event.target.checked } : row
        );*/
        console.log('74 : '+JSON.stringify(this.delShipments));

    }
 handleRowSelect(event) {
        const id = event.target.dataset.id;
        for(let i=0;i<this.delShipments.length;i++)
        {
            if(this.delShipments[i].Id == id)
            {
                this.delShipments[i].selected = event.target.checked;
                this.delShipments[i].showReason = !(event.target.checked);
                if(event.target.checked == true)
                {
                   this.delShipments[i].reason = 'none';
                }
            }
        }
        console.log('99=> : '+JSON.stringify(this.delShipments));
    }
    handleSelectAll(event) {
        const checked = event.target.checked;
        this.allSelect = checked;
        for(let i=0;i<this.delShipments.length;i++)
        {
            this.delShipments[i].selected = event.target.checked;
            this.delShipments[i].showReason = !(event.target.checked);
            if(event.target.checked == true)
            {
                this.delShipments[i].reason = 'none';
            }
        }
        console.log('82 ALL : '+JSON.stringify(this.delShipments));
    }   
    @track attempts = 0;
    @track showResend=false;
 verify_otp(event)
 {
     var v1 = this.v1;
     var v2 = this.v2;
     var v3 = this.v3;
     var v4 = this.v4;
     var finalOTP;
        if(v1 != null && v2 != null && v3 != null && v4 != null )
        {
            this.attempts++;
            console.log('392 attempts :'+this.attempts);
            if(this.attempts<=3)
            {
                finalOTP = this.v1 + this.v2 + this.v3 + this.v4;
                console.log('93 inside verify_otp : '+finalOTP);
                if(finalOTP==this.selectedSingleDelivery.OTP__c)
                {
                    console.log('633333 AAAAA');
                    // this.showToast('success','OTP Verified Successfully','success'); 
                    getShipments({delId :this.selectedSingleDelivery.Id}).then(res=>{
                            console.log('78 Got Shipments :'+JSON.stringify(res));
                            if(res!=null && res!='')
                            {
                                console.log('84444444444');
                                this.delShipments = res;
                                this.delShipments.forEach(row => {
                                    console.log('86 :'+row.Name);
                                row.selected = true; 
                                row.totalSb = row.SecureBags__r.length;
                                row.reason = 'none';  
                                row.showReason = false;          
                                console.log('98 ===>>>>> Each Row :'+JSON.stringify(row));
                                /*
                                const saved = sessionStorage.getItem('myWizardState');
                                    if (saved) {
                                        console.log('810000 this.delShipments :'+JSON.stringify(this.delShipments));
                                        this.wizardState = JSON.parse(saved);
                                        this.wizardState.currentStep = 5;
                                        this.wizardState.delShipments = this.delShipments;
                                        sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
                                        console.log('783 this.wizardState :'+JSON.stringify(this.wizardState));
                                    }*/

                                    //Added By Rafi Khan to lock screen
                                    this.saveWizardState(5);



                                    
                                 });
                                this.showShipments = true;
                                this.showOtpWisnow = false;
                            }
                            else
                            {

                            }
                    }).catch(error=>{
                            console.log('80 Error');
                    });

                    
                }
                else
                {
                    console.log('6888');
                    this.v1=null;
                    this.v2=null;
                    this.v3=null;
                    this.v4=null;
                    this.showToast('error','Enter OTP was Wrong','error');
                }
            }
            else
            {
                this.showToast('error',' 3 Attempts Over','error');
                this.showResend=true;
            }
     } 
     else
     {
        this.showToast('error','Enter OTP and Proceeds','error');
     } 

     console.log('58 Delivery OTP : '+this.selectedSingleDelivery.OTP__c); 
 }

 resendotp(event)
 {
    this.attempts = 0;
    if(this.selectedSingleDelivery!=null)
    {
        let delIdList = [];
        delIdList.push(this.selectedSingleDelivery.Id);
        resendOtp({
            deliveryIdList : delIdList
        }).then(res=>{
            console.log('String :'+JSON.stringify(res));
            console.log('String :'+res);
            let newOtp = JSON.stringify(res);
            if(!newOtp.includes('Fail'))
            {
                this.selectedSingleDelivery.OTP__c = res;
                this.showToast('success','OTP Verified Successfully','success');
                this.showResend=false;
            }
            else
            {
                this.showToast('error',JSON.stringify(res),'error');
            }
        }).catch(err=>{
            this.showToast('error',JSON.stringify(err),'error');
        });
    }

 }
handleInput(event) {
        const field = event.target.name;
        const value1 = event.target.value;
        console.log('field :'+field);
        console.log('value1 :'+value1);
        switch(field)
        {
            case "v1": this.v1=value1;break;
            case "v2": this.v2=value1;break;
            case "v3": this.v3=value1;break;
            case "v4": this.v4=value1;break;
        }

        const inputElement = event.target;
        
        const currentIndex = parseInt(inputElement.dataset.index, 10);
        const value = inputElement.value;
        console.log('Value :'+value);
        // Check if the value is a digit
        if (value.length === 1 && /\d/.test(value)) {
            const nextIndex = currentIndex + 1;
            const nextInputElement = this.template.querySelector(`input[data-index="${nextIndex}"]`);

            if (nextInputElement) {
                nextInputElement.focus();
            }
        }
    }

goBack()
{
    this.showMain = true;
    this.showsub1=false; 
    this.selectedDeliveries=null;
    this.selectedAddress=null;
    this.selectedSingleDelivery=null;
    /* Session Store */
    /*
    const saved = sessionStorage.getItem('myWizardState');
    if (saved) {
        this.wizardState = JSON.parse(saved);
        this.wizardState.currentStep = 1;
        sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
    }*/
    this.saveWizardState(1);
    
}
clickverifyOtp(event)
{    
    this.showOtpWisnow=true;
    this.showSingleDelivery = false;
    /*
    const saved = sessionStorage.getItem('myWizardState');
    if (saved) {
        this.wizardState = JSON.parse(saved);
        this.wizardState.currentStep = 4;
	    sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
    }*/

    //Added By Rafi Khan for screen locking
    this.saveWizardState(4);

}
back2()
{
    this.showOtpWisnow=false;
    this.showSingleDelivery = true;
}
back()
{
            this.totalSecureBags = null;
            this.showSingleDelivery=false;
            this.showMain = false;
            this.showsub1=true;
/*
const saved = sessionStorage.getItem('myWizardState');
    if (saved) {
        this.wizardState = JSON.parse(saved);
        this.wizardState.currentStep = 2;
        sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
    }*/

    //Added by Rafi Khan to lock screen
    this.saveWizardState(2);
}

allSecureBagsToShow;
isBulkDeliveryAddress=false;
selectedD(event)
{
    this.isLoading=true;
   const selectedD = event.currentTarget.dataset.id;
    console.log('Slected selectedD', selectedD); 
    let foundRow = this.selectedDeliveries.find(r => r.Name === selectedD);
    if(foundRow!=null)
    {
        if(foundRow.Address__c!=null)
        {
            let address = foundRow.Address__r;
            console.log('761 address :'+JSON.stringify(address));
             this.isBulkDeliveryAddress = address.BulkDelivery__c;
        }
        console.log('764 this.isBulkDeliveryAddress :'+this.isBulkDeliveryAddress);
        console.log('765 selected Delivery :'+JSON.stringify(foundRow));
       this.selectedSingleDelivery = {
    ...foundRow,
    maskedContact: this.maskMobile(foundRow.Consignee_Contact__c)
        };


        //Added by Rafi Khan for allow OTP or not.
        const otpRequired = foundRow?.Consignee_Account__r?.OTP_Required__c;
        this.allowSkipOtp = (otpRequired === false || otpRequired == null);
        //upto here

        getSB_ByDelivery({delId : foundRow.Id}).then(result=>{
            console.log('SIZE :'+result.length);
            this.totalSecureBags = result.length;
            this.allSecureBagsToShow = result;
            if(this.totalSecureBags>0)
            {
                this.showSingleDelivery=true;
                this.showMain = false;
                this.showsub1=false;
                /*
                const saved = sessionStorage.getItem('myWizardState');
                if (saved) {
                    this.wizardState = JSON.parse(saved);
                    this.wizardState.currentStep = 3;
                    this.wizardState.selectedSingleDelivery = this.selectedSingleDelivery;
                    this.wizardState.allSecureBagsToShow = this.allSecureBagsToShow;
                sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
                }*/
                this.saveWizardState(3);
            }
            else
            {
                this.showToast('Error', 'No Securebags Found for this Delivery', 'error');
            }
            
        }).catch(error=>{

        });
        this.isLoading=false; 
    }
    else
    {
        this.isLoading=false; 
    }
    console.log('128 this.selectedSingleDelivery:'+JSON.stringify(this.selectedSingleDelivery));

}

selectedAddressonClick(event)
{   

    const selectedAddress = event.currentTarget.dataset.id;
    console.log('Slected selectedAddress', selectedAddress);
    this.selectedAddress = selectedAddress;
    let foundRow = this.rows.find(r => r.addressName === selectedAddress);
    this.selectedDeliveries = foundRow.delList.map(row => {
    return {
        ...row,
        maskedContact: this.maskMobile(row.Consignee_Contact__c)
    };
});

    console.log('36 delList :'+JSON.stringify(this.selectedDeliveries));
    this.showMain = false;
    this.showsub1=true;

    this.selectedDeliveries.forEach(row => {
    console.log('Each Name:'+row.Name);
    console.log('Owner Name:'+row.Owner.Name);
    console.log('Shipper_Contact__c:'+row.Shipper_Contact__c);
    console.log('Shipper_Email__c:'+row.Shipper_Email__c);
    console.log('Each row.Delivery_Lines__r:'+JSON.stringify(row.Delivery_Lines__r));
    let lines = row.Delivery_Lines__r;
    console.log('Each lines:'+JSON.stringify(lines));
    console.log('Each Name:'+lines.length);
    row.ItemCount = lines.length;
    if(lines.length>0)
    {
        if(lines[0].Shipment__c!=null)
        {
            let name = lines[0].Shipment__r.Shipper_Name_TMS__r.Name;
            row.SelecteAddress = name;
            console.log('705 :'+name);
        } 
        let AccountNames = [];
        let UniqueAccountNames='';
        let i=1;
        lines.forEach(line => {
            console.log('710 :'+line.Shipment__c);
            if(line.Shipment__c!=null)
            { 
                if (!AccountNames.includes(line.Shipment__r.Shipper_Name_TMS__r.Name)) 
                {
                    AccountNames.push('Shipper '+i+': '+line.Shipment__r.Shipper_Name_TMS__r.Name);
                    i++;
                }
            }                   
        }); 
        UniqueAccountNames = AccountNames.join('; ');   
        row.UniqueAccountNames = UniqueAccountNames;   
    }
    let shipAdd = row.Shipper_Address__r; 
   // row.SelecteAddress = shipAdd.Name;
     
    console.log('103 ===>>>>> Each Row :'+JSON.stringify(row));
});
    this.allselectedDeliveries = this.selectedDeliveries;

    //Added By Rafi Khan to lock this screen on reload
    this.saveWizardState(2);

    /*
    const saved = sessionStorage.getItem('myWizardState');
    if (saved) {
        this.wizardState = JSON.parse(saved);
        this.wizardState.currentStep = 2;
        this.wizardState.selectedDeliveries = this.selectedDeliveries;
        this.wizardState.selectedAddress = this.selectedAddress;
    }
    else
    {
        this.wizardState.currentStep = 2;
        this.wizardState.selectedDeliveries = this.selectedDeliveries;
        this.wizardState.selectedAddress = this.selectedAddress;
    }
    sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
    */
}
groupDeliverisByAddress(deliveries) {
            const grouped = {};
        console.log('27 inside groupDeliverisByAddress');
        deliveries.forEach(del => {
                  //  console.log('del :'+JSON.stringify(del));
                    if(del.Address__c!=null)
                    {
                        const addressName = del.Address__r.Name; 
                        const newRow = {
                            addressName: addressName,
                            count: 0,
                            delList: [],
                            deliveryAdddressStop : del.Delivery_Address_Stop__r.Name
                        };

                        // Correct way to log object
                       // console.log('40 newRow:', JSON.stringify(newRow));
                        if(this.rows.length==0)
                        {
                          //  console.log('43 rows :'+JSON.stringify(this.rows));
                            let delList = newRow.delList;
                            delList.push(del);
                            newRow.delList = delList;
                          //  console.log('47 delList :'+JSON.stringify(delList));
                            this.rows = [...this.rows, newRow];
                            
                        }
                        else{
                            console.log('52222 addressName :'+addressName);
                           // console.log('52222 All rows :'+JSON.stringify(this.rows));
                            let foundRow = this.rows.find(r => r.addressName === addressName);
                            
                              // console.log('55 foundRow :'+JSON.stringify(foundRow));
                               if(foundRow!=null)
                               {
                                    foundRow.delList.push(del);
                               }
                               else{
                                    let delList = newRow.delList;
                                    delList.push(del);
                                    newRow.delList = delList;
                                    this.rows = [...this.rows, newRow];
                               }                               
                        }
                        // console.log('499999 All rows :'+JSON.stringify(this.rows));
                        /*
                        if (!grouped[addressName]) {
                            grouped[addressName] = [];
                        }

                        grouped[addressName].push(del);
                        */
                    }
                    
                });

        // Reassign for reactivity
        this.deliveriesByAddress = grouped;
        // console.log('41 this.rows :'+JSON.stringify(this.rows));
         for(let i=0;i<this.rows.length;i++)
         {
            console.log('Address addressName :'+this.rows[i].addressName);
            console.log('Address delList.length :'+this.rows[i].delList.length);
            this.rows[i].count = this.rows[i].delList.length;
            console.log('Address count:'+this.rows[i].count);
         }
        this.allrows = this.rows;
         
}
    phtotIdUploaded = false;
    disableComplete=false;
    isSignUploaded = false;
    changedesignation(event)
    {
        let desig = event.target.value;
        if(desig!=null && desig!='')
        {
            this.designation = desig;
        }
        else
        {
            this.designation = null;
        }
        
    }
signatureResult(event)    
{
    this.isSignUploaded = event.detail;
    console.log('1145 isSignUploaded :'+this.isSignUploaded);
}
completeDelivery()
{
    console.log('1136 designation :'+this.designation);
    this.isLoading=true;
    let validation = false;
    this.disableComplete = true;
    if(this.designation==null)
    {
        validation = true;
    }
    if(this.isSignUploaded==false)
    {
        validation = true;
        this.showToast('Error', 'Upload Signature and Proceeds.', 'error');

    }
    console.log('1136 validation :'+validation);
    this.sbList.forEach(sb => {
        console.log('SB Id:', sb.Id);
        console.log('Shipment:', sb.Shipment__c);
        if(sb.isisFileUploadedsb == false)
        {
            validation = true;
        }
    });
    if(this.phtotIdUploaded == false)
    {
        validation = true;
        this.isLoading=false;
    }
    if(validation)
    {
        this.showToast('Error', 'Upload Files and Proceeds.', 'error');
        this.isLoading=false;
        this.disableComplete = false;
    }
    else
    {
        this.isLoading=true;
        completeDeliveries({
            secureBagList : this.sbList,
            shipmentsMap : this.shipmentReasonMap,
            designation : this.designation
            }).then(res=>{
            console.log('res :'+JSON.stringify(res));
            
            if(res=='success')
            {
                this.isLoading=false;
                this.showToast('success', 'Success.', 'success');
                //sessionStorage.removeItem('myWizardState');
                this.resetWizardState();
                window.location.reload(); 

            }
            else
            {
                this.isLoading=false;
                this.showToast('Error', res, 'error');
                this.this.disableComplete = false;
            }
                       
        }).catch(err=>{
            this.isLoading=false;
            this.this.disableComplete = false;
        });
    }
    this.isLoading=false;
}

// photo implementation
uploadDeliverd(event) {
    const sbId = event.target.dataset.sbid; 
    const uploadedFiles = event.detail.files;
    console.log('Secure Bag Id:', sbId);
    console.log('Uploaded files:', uploadedFiles);
    const sbRow = this.sbList.find(sb => sb.Id === sbId);
    console.log('518 Uploaded files:', JSON.stringify(sbRow));

    console.log('518 Uploaded files:', JSON.stringify(sbRow));
    

        const input = document.createElement('input');
        input.type = 'file';
        input.accept =  'image/jpeg,image/png,application/pdf,.doc,.docx';

        input.onchange = async () => {
            try {
                const file = input.files[0];
                if (!file) return;

                let base64Data;

                // IMAGE → resize + compress
                if (file.type.startsWith('image/')) {
                    const resizedImage = await this.resizeImage(file);
                    base64Data = resizedImage.split(',')[1];
                }
                // PDF / DOC → upload as-is
                else {
                    base64Data = await this.readFileAsBase64(file);
                }

                let selectedSelectedShipment = [];
                selectedSelectedShipment.push(sbRow.Shipment__c);
                console.log('553 selectedSelectedShipment :'+JSON.stringify(selectedSelectedShipment));
                this.isLoading = true;
                await saveDeliveryLinesPhoto({
                        shipList: selectedSelectedShipment,
                        fileData: base64Data,
                    });                

                this.showToast( 'Success',  `POD File "${file.name}" uploaded successfully`, 'success' );
                this.isLoading = false;
                sbRow.isisFileUploadedsb = true;

            } catch (error) {
               // console.error(error);
                this.showToast( 'Error', 'POD File upload failed', 'error' );
                this.isLoading = false;
            }
        };
        input.click();
}

    //Code for ReceiverId Photo Upload
    uploadIDPhoto(event) {

        

        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/jpeg,image/png,application/pdf,.doc,.docx';

        input.onchange = async () => {
            try {
                const file = input.files[0];
                if (!file) return;

                let base64Data;

                // IMAGE → resize + compress
                if (file.type.startsWith('image/')) {
                    const resizedImage = await this.resizeImage(file);
                    base64Data = resizedImage.split(',')[1];
                }
                // PDF / DOC → upload as-is
                else {
                    base64Data = await this.readFileAsBase64(file);
                }

                let selectedSelectedShipment = [];
                console.log('607 this.sbList :'+JSON.stringify(this.sbList));
                for (let i = 0; i < this.sbList.length; i++) {
                        console.log('607 A this.sbList :'+this.sbList[i].Shipment__c);
                        //selectedSelectedShipment.push(this.sbList[i].Shipment__c);
                        if (!selectedSelectedShipment.includes(this.sbList[i].Shipment__c)) {
                                selectedSelectedShipment.push(this.sbList[i].Shipment__c);
                            }
                        console.log('607 B this.sbList :'+this.sbList[i].Shipment__c);
                }
                this.isLoading = true;
                await saveReceiverIdPhoto({
                    shipList: selectedSelectedShipment,
                    fileData: base64Data,
                    });

                this.showToast( 'Success',  `File "${file.name}" uploaded successfully`, 'success' );
                this.isLoading = false;
                this.phtotIdUploaded = true;

            } catch (error) {
                console.error(error);
                this.showToast( 'Error', 'Receiver File upload failed', 'error' );
                this.isLoading = false;
            }
        };
        input.click();

    }

    //Added By Rafi Khan for session storage
    /* ===============================
    WIZARD STATE SAVE / RESTORE
    ================================= */

    saveWizardState(stepNumber) {
    this.wizardState = {
        currentStep: stepNumber,
        selectedDeliveries: this.selectedDeliveries || null,
        selectedAddress: this.selectedAddress || null,
        selectedSingleDelivery: this.selectedSingleDelivery || null,
        delShipments: this.delShipments || null,
        allSecureBagsToShow: this.allSecureBagsToShow || null,
        sbList: this.sbList || null
    };

    sessionStorage.setItem('myWizardState', JSON.stringify(this.wizardState));
    }

    /* Restore Wizard On Reload */
    restoreWizardState() {
    const saved = sessionStorage.getItem('myWizardState');

    if (saved) {
        this.wizardState = JSON.parse(saved);
        this.pageToOpen(this.wizardState);
    } else {
        this.showMain = true;
        this.showsub1 = false;
        this.showSingleDelivery = false;
        this.showOtpWisnow = false;
        this.showShipments = false;
        this.showsecureBagsWindow = false;
        this.confirmWindow = false;
    }
    }

    /* Reset Wizard (Call Only After Completion) */
    resetWizardState() {
    sessionStorage.removeItem('myWizardState');
    }


    skipOtpAndProceed() {

        if (!this.allowSkipOtp) {
            this.showToast('Error', 'OTP is mandatory for this customer.', 'error');
            return;
        }

        this.isLoading = true;

        getShipments({ delId: this.selectedSingleDelivery.Id })
            .then(res => {

                if (res && res.length > 0) {

                    this.delShipments = res;

                    this.delShipments.forEach(row => {
                        row.selected = true;
                        row.totalSb = row.SecureBags__r.length;
                        row.reason = 'none';
                        row.showReason = false;
                    });

                    this.showShipments = true;
                    this.showOtpWisnow = false;

                    // Maintain screen lock
                    this.saveWizardState(5);

                } else {
                    this.showToast('Error', 'No Shipments Found.', 'error');
                }

                this.isLoading = false;
            })
            .catch(error => {
                console.error(error);
                this.isLoading = false;
            });
    }




}