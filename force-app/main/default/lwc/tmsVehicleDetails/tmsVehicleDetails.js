import { LightningElement,track,wire,api } from 'lwc';
import {ShowToastEvent} from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';

import createUpdateRecord from '@salesforce/apex/TMSVehicleDetailsController.createUpdateRecord';
import getUserInfo from '@salesforce/apex/TMSVehicleDetailsController.getUserInfo';


export default class TmsVehicleDetails extends LightningElement {
    @track isLoad = false;
    @track isStartScreen = false;
    @track isEndScreen = false;
    @track mainScreen = true;
    @track selectedRecord = '';
    @track selectedRecord1 = '';
    @track startKM ='';
    @track tmpStartKM = '';
    @track endKM = '';
    @track tmpEndKM = '';
    @track vehicleNumber;
    @track imageToSave;
    @track isImageUploaded = false;
    @track uploadedMessage;
    @track modeSelection;
    value = 'select';
    typeValue = 'select';
    routeTypeValue ='select';

    @api vehicleIdSelected;
    @api vehSelectedId;
    @api entryType;
    @api startScreen;

    connectedCallback() {
        console.log('34 vehicleIdSelected :'+this.vehicleIdSelected);
        console.log('35 entryType :'+this.entryType);
        console.log('36 startScreen :'+this.startScreen);
        console.log('36 vehSelectedId :'+this.vehSelectedId);
        if(this.startScreen!=true)
        {
             console.log('38 False :');
            this.value ='end';
            this.modeSelection='end';
            this.isEndScreen=true;
            this.isStartScreen=false;
            this.vehicleNumber = this.vehSelectedId;
        }
        else
        {
            console.log('45 true :');
            this.value ='start';
            this.modeSelection='start';
            this.isStartScreen=true;
            this.isEndScreen=false;
            this.vehicleIdSelected = null;
        }
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => { 
                this.latitude = position.coords.latitude;
                this.longitude = position.coords.longitude; 
            });
        }
    }
get reportingTimeFormatted() {
    return this.formatDate(this.selectedRecord.Reporting_Time__c);
}

get scheduleTimeFormatted() {
    return this.formatDate(this.selectedRecord.Schedule_Time__c);
}

formatDate(dateValue) {
    if (!dateValue) return '';

    return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata'
    }).format(new Date(dateValue));
}
    get options() {
        return [
            { label: 'Select', value: 'select' },
            { label: 'Start KM', value: 'start' },
            { label: 'End KM', value: 'end' },  
        ];
    }
    get RouteTypeOptions() {
        return [
            { label: 'Select', value: 'select' },
            { label: 'Local', value: 'Local' },
            { label: 'Outstation', value: 'Outstation' },  
        ];
    }

    get typeOptions() {
        return [
            { label: 'Select', value: 'select' },
            { label: '1', value: '1' },
            { label: '2', value: '2' },  
            { label: '3', value: '3' },
            { label: '4', value: '4' },
        ];
    }

    handleChange(event) {
        this.value = event.detail.value;
        this.modeSelection = event.detail.value;
        console.log('80 this.value: '+this.value);
        console.log('80 this.modeSelection: '+this.modeSelection);
        if(this.value != '' && this.value != null){
            if(this.value == 'start'){
                this.mainScreen = true;
                this.isStartScreen = true;
                this.isEndScreen = false;
            }
            if(this.value == 'end'){
                this.mainScreen = true;
                this.isStartScreen = false;
                this.isEndScreen = true;
            }

        } else {
            this.showToast('Error ','Select either Start or End option to proceed','error');
        }

    }
handleChangeRouteType(event) {
    this.routeTypeValue = event.detail.value;
    console.log('114 this.routeTypeValue :'+this.routeTypeValue);
    
}

    @wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }



    lookupData(event){        
        this.selectedRecord=event.detail.selectedRecord;
        console.log('122 this.selectedRecord :'+JSON.stringify(this.selectedRecord));
        this.vehicleNumber = this.selectedRecord.Id;
        console.log('124 vehicleNumber :'+this.vehicleNumber);
    }

    userlookupData(event){
        this.selectedRecord1=event.detail.selectedRecord;
    }

    handleStartKMChange(event){
        this.tmpStartKM = event.target.value;
        console.log('for checking this.tmpStartKM : ',this.tmpStartKM);

        if (!this.isNumber(this.tmpStartKM)) {
            this.showToast('Error ','Enter Numbers Only', 'error');
                
        } else {
            this.startKM = this.tmpStartKM;
        }
    }

    handleEndKMChange(event){
        this.tmpEndKM = event.target.value;

        if (!this.isNumber(this.tmpEndKM)) {
            this.showToast('Error ','Enter Numbers Only', 'error');
                
        } else {
            this.endKM = this.tmpEndKM;
        }
    }

    isNumber(value){
        return !isNaN(parseFloat(value)) && isFinite(value);
    }

    fileUplaodChange(event) {
        this.isLoad = true;
        const file = event.target.files[0];
       // this.vehicleNumber = event.target.name;
        console.log('156 this.vehicleNumber :'+this.vehicleNumber);
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeImage(file)
                    .then((resizedImage) => {
                        if (!resizedImage) {
                            this.showToast('Error', 'Please select an image.', 'error');
                            return;
                        } else {
                            this.isLoad = false;
                            this.showToast('Success','Image Selected Successfully','success');
                            this.isImageUploaded = true;
                            this.uploadedMessage = 'Image selected Successfully';
                        }
                        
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

                    
                    ctx.font = '16px Arial';
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
					ctx.fillText(`Username: ${this.username}`, 10, canvas.height - 60);
					ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, canvas.height - 45);
                    ctx.fillText(`Latitude: ${this.latitude}`, 10, canvas.height - 30);
					ctx.fillText(`Longitude: ${this.longitude}`, 10, canvas.height - 15);

                    const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                    this.imageToSave = resizedImage;
                    resolve(resizedImage);
                };
            };
            reader.readAsDataURL(file);
        });
    }
// added for Date validation by Imran 21-04-2026
isToday(dateTimeStr) {
    if (!dateTimeStr) return false;

    // "21/04/2026, 1:00 am"
    const [datePart] = dateTimeStr.split(',');

    const [day, month, year] = datePart.split('/').map(Number);

    const today = new Date();

    return (
        day === today.getDate() &&
        (month - 1) === today.getMonth() &&
        year === today.getFullYear()
    );
}

    handleSave(event){

        console.log('261 reportingTimeFormatted:'+this.reportingTimeFormatted);
        let todayValidation = this.isToday(this.reportingTimeFormatted);
        console.log('261 todayValidation:'+todayValidation);
        if(todayValidation)
        {
            
            this.isLoad = true;
            console.log('to check this.typeValue : ',this.typeValue);
            console.log('224 this.value: '+this.value);
            console.log('225 this.modeSelection: '+this.modeSelection);  
            let timeValidation = true;
            if(this.selectedRecord!=null && this.selectedRecord!='' && this.value == 'start') 
            {
                if(this.selectedRecord.Reporting_Time__c!=null && this.selectedRecord.Reporting_Time__c!='' &&
                this.selectedRecord.Schedule_Time__c!=null && this.selectedRecord.Schedule_Time__c!='' )
                {
                    timeValidation=true;
                }
                else{
                timeValidation=false; 
                }
            }
                
            if(timeValidation && this.imageToSave != undefined && (this.startKM != '' || this.endKM != '') && this.typeValue != 'select' && this.value != 'select'){
                createUpdateRecord({
                    blobData : this.imageToSave,
                    vehicleNumber : this.vehicleNumber,
                    escorter : this.selectedRecord1.Id,
                    typeValue : this.typeValue,
                    startKM : this.startKM,
                    endKM : this.endKM,
                    modeSelection : this.modeSelection,
                    routeType : this.routeTypeValue
                }).then(result=>{
                    console.log('result : ',result);
                    if(result=='success')
                        {
                            this.showToast('Success ','Vehicle Data Record Created Successfully.','success');
                            this.isLoad = false;
                            this.startKM = '';
                            this.endKM = '';
                            this.imageToSave = '';
                            this.vehicleNumber = '';
                            this.selectedRecord = '';
                            window.location.reload();
                        }
                        else
                        {
                            this.isLoad = false;
                            this.showToast('error ',result,'error');
                        }
                }).catch(error=>{
                    this.showToast('Error ','Error in creating or saving record '+'error');
                    console.log('error while creating record : ',error);
                    this.isLoad = false;
                })

            } else {
                let msg='Error : ';
                if(!timeValidation)
                {
                    msg+='Select Vehicle with Schedule and Reporting Time';
                }
                if(!this.isImageUploaded)
                {
                    msg+=', Upload Image and enter data';
                }
                else
                {
                    msg+=', Enter all Mandatory Values to Save';              
                }
                this.showToast('Error ',msg,'error');
                this.isLoad = false;
            }           
        }
        else
        {
            this.showToast('Error ','Vehicle Reporting Time Add Properly','error');
        }

    }
   
    handleTypeChange(event) {
        this.typeValue = event.detail.value;
        
    }
    showToast(title, message, variant) {
    const evt = new ShowToastEvent({
        title: title,
        message: message,
        variant: variant,
    });
    this.dispatchEvent(evt);
    }

}