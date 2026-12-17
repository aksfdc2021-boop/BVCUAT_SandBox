import { LightningElement, api, track, wire } from 'lwc';
import cancelDelivery from '@salesforce/apex/CancelDeliveryController.cancelDelivery';
import getUserInfo from '@salesforce/apex/CancelDeliveryController.getUserInfo';
import {NavigationMixin} from 'lightning/navigation';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { CloseActionScreenEvent } from 'lightning/actions';

export default class CancelDeliveryLwc extends NavigationMixin(LightningElement) {

    @api recordId;

    selectedReason;
    base64Data;

    @track isLoading = false;
    @track isDisabledPOD = false;
    @track isDisabledButtons = false;

    reasonOptions = [
        { label: 'Consignee address not accessible', value: 'Consignee address not accessible' },
        { label: 'Consignee authorised person not available', value: 'Consignee authorised person not available' },
        { label: 'Consignee premises closed', value: 'Consignee premises closed' },
        { label: 'Consignee shifted to another address', value: 'Consignee shifted to another address' },
        { label: 'Consignment held as per instructions of statutory authorities', value: 'Consignment held as per instructions of statutory authorities' },
        { label: 'Consignment held at BVC office as per shipper instructions', value: 'Consignment held at BVC office as per shipper instructions' },
        { label: 'Consignment partially received', value: 'Consignment partially received' },
        { label: 'Consignment received in damage condition', value: 'Consignment received in damage condition' },
        { label: 'Credit Issues', value: 'Credit Issues' },
        { label: 'Customer refused Delivery', value: 'Customer refused Delivery' },
        { label: 'Delivery could not be made due to natural disasters', value: 'Delivery could not be made due to natural disasters' },
        { label: 'Load received late due to flight delay, scheduled for next day trip', value: 'Load received late due to flight delay, scheduled for next day trip' },
        { label: 'Market Holiday', value: 'Market Holiday' },
        { label: 'Network Trip schedule for other day', value: 'Network Trip schedule for other day' },
        { label: 'Non-Serviceable Location', value: 'Non-Serviceable Location' },
        { label: 'Political disturbance', value: 'Political disturbance' },
        { label: 'Trip rescheduled', value: 'Trip rescheduled' },
        { label: 'Vehicle breakdown', value: 'Vehicle breakdown' }
    ];

    mandatoryImageReasons = [
        'Consignee premises closed',
        'Consignee authorised person not available',
        'Vehicle breakdown'
    ];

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
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => {
                this.latitude = position.coords.latitude;
                this.longitude = position.coords.longitude;
                console.log('In connectedCallback this.latitude'+this.latitude);
                console.log('In connectedCallback this.longitude'+this.longitude);
            });
        }
        console.log('In connectedCallback this.username'+this.username);
        console.log('In connectedCallback new Date().toLocaleString()'+new Date().toLocaleString());
    }

    handleReasonChange(event){
        this.selectedReason = event.detail.value;
    }

    handleFileChange(event) {
        this.isLoading = true;
        const file = event.target.files[0];
        //let recId = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeImage(file)
                    .then((resizedImage) => {
                        this.showToast('Success', 'Image Compressed successfully.','success');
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
					ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, canvas.height - 30);
                    //ctx.fillText(`Latitude: ${this.latitude}`, 10, canvas.height - 30);
                    //ctx.fillText(`Longitude: ${this.longitude}`, 10, canvas.height - 15);

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                    this.base64Data = resizedImage.split(',')[1];
                    this.isLoading = false;
                    resolve(resizedImage);
                    
                };
            };
            reader.readAsDataURL(file);
        });
    }

    get isImageRequired(){
        return this.mandatoryImageReasons.includes(this.selectedReason);
    }


    handleCancelDelivery(){

        if(!this.selectedReason){
            this.showToast('Error','Select cancellation reason','error');
            return;
        }

        // Check if selected reason requires image
        const isImageMandatory = this.mandatoryImageReasons.includes(this.selectedReason);

        if(isImageMandatory && !this.base64Data){
            this.showToast('Error','Image is mandatory for this cancellation reason','error');
            return;
        }        this.isLoading = true;

        cancelDelivery({
            recordId : this.recordId,
            reason : this.selectedReason,
            base64Data : this.base64Data
        })
        .then(() => {
            this.isLoading = false;

            this.showToast('Success','Delivery cancelled successfully','success');

            this.dispatchEvent(new CloseActionScreenEvent());
            this.isDisabledButtons = true;
            this.isDisabledPOD = true;

        })
        .catch(error => {
            this.isLoading = false;
            this.showToast('Error',error.body.message,'error');

        });

    }

    closeAction(){
        this.dispatchEvent(new CloseActionScreenEvent());
    }

    showToast(title,message,variant){

        this.dispatchEvent(
            new ShowToastEvent({
                title:title,
                message:message,
                variant:variant
            })
        );
    }

}