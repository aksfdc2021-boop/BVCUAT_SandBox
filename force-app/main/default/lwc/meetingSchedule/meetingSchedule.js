import { LightningElement,track, api, wire } from 'lwc';
import { getLocationService } from 'lightning/mobileCapabilities';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import uploadFile from '@salesforce/apex/MeetingScheduleHelper.uploadFile';//saveMS
import SaveRecord from '@salesforce/apex/MeetingScheduleHelper.SaveRecord';
import getUserInfo from '@salesforce/apex/MeetingScheduleHelper.getUserInfo';
export default class MeetingSchedule extends LightningElement {
    @api apiKey;
    @track mapMarkers=[];
    @track markVar=[];
    @track myLocation;
    @track recId;
    @track notes;
    @track duration;
    @track time;
    @track customer='';
    @track user;
    @track visitDate;
    @track location=[];
    @track lat;
    @track lon;
    @track showRecordForm = false;
    @track showButtons = true;
    @track username = '';
    @track latitude;
	@track longitude;
    @track isLoad = false;

isLoading = false;

    @track activeButton='custom-button-active';
    @track activeButton1='custom-button-off';
    
    @wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }



    fileData
    openfileUpload(event) {
        console.log('openfileUpload Event');
        const file = event.target.files[0]
        var reader = new FileReader()
        reader.onload = () => {
            var base64 = reader.result.split(',')[1]
            this.fileData = {
                'filename': file.name,
                'base64': base64,
            }          
            console.log(this.fileData)
        }
        reader.readAsDataURL(file)
    }


@track customerName='';

changeValue(event)
{
    
    const inputName = event.target.name;
    console.log('Value :'+event.detail.value);
    console.log('customer inputName :'+inputName);
   
    switch(inputName)
    {
        case 'customer':this.customer=event.target.value;
                console.log('event.target.value :'+event.target.value);
                        var x =event.detail.value
                        console.log('customer Id :'+this.customer);
                        break;
        case 'User':this.user=event.detail.value;
                    console.log('user :'+this.user);
                    break;
        case 'Visit Date':this.visitDate=event.detail.value;
                        console.log('visitDate :'+this.visitDate);
                        break;
        case 'Time':this.time=event.detail.value;
                    console.log('time :'+this.time);
                    break;
        case 'Duration(Hrs)':this.duration=event.detail.value;
                        console.log('duration :'+this.duration);
                        break;
        case 'Notes':this.notes=event.detail.value;
                    console.log('notes :'+this.notes);
                    break;
        case 'customerName':this.customerName=event.detail.value;
                    console.log('customerName :'+this.customerName);
                    break;
        default:;
    }
    
    
}    
     uploadFile() {
        console.log('File uploadFile');
        console.log('File 123');
        console.log('File this.recId :'+this.recId);
        this.fileData.recordId=this.recId;
        const {base64, filename, recordId} = this.fileData
        uploadFile({ base64, filename, recordId }).then(result=>{          
          console.log('Result :'+result);
        }).catch(error=>{
            console.log('error :'+error);
        });
    }


//Added By Rafi for image compression.
fileUplaodChange(event) {
        this.isLoad = true;
        const file = event.target.files[0];
        //let weightNumber = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeImage(file)
                    .then((resizedImage) => {
                        this.isLoad = false;
                        this.showToast('Success', ' Photo uplaod successfully', 'success');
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
					ctx.fillText(`Datetime: ${this.currentDate}`, 10, canvas.height - 45);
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


    showToast(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant,
        });
        this.dispatchEvent(evt);
    }
//Upto here

clearValues()
{
    this.showRecordForm = false;
    this.showButtons = true;
    this.isExistingCustomer = false;
    this.customer = '';
    this.user = '';
    this.duration = '';
    this.time = null;
    this.visitDate = '';
    this.notes = null;
    this.imageToSave = '';
    this.customerName='';
}
saveRecord(event)
{
    console.log('this.customer:'+this.customer);
    console.log('this.customerName : '+this.customerName); 
    console.log('this.user:'+this.user);
    console.log('this.duration:'+this.duration);
    console.log('this.notes:'+this.notes);
    console.log('this.visitDate:'+this.visitDate);
    console.log('this.imageToSave : '+this.imageToSave);  
    this.isLoading = true;
     
if((this.customer!='' || this.customerName!='') && this.duration!=''&&this.notes!='' && this.time!=null&&this.visitDate!=null&&this.imageToSave)
//if(this.user!=''&&this.customer!='')
{

    let customer = JSON.stringify(this.customer);
    let user;// = JSON.stringify(this.user);    
    let tm = JSON.stringify(this.time);
    tm=tm.replace('"', '');
    tm=tm.replace('"', '');
    console.log('tm :'+tm); 
    // Date visitedDate = this.visitDate;
    SaveRecord({
        CustomerId:this.customer,
        UserId:user,
        Notes:this.notes,
        Duration:this.duration,
        visitedDate:this.visitDate,
        visitedTime: tm,
        blobData: this.imageToSave,
        customerName:this.customerName
        }).then(result => {
                console.log('res:'+result); 
                this.clearValues();   

                // Simulate server call
                setTimeout(() => {
                    this.isLoading = false;
                }, 3000);     
                /*if(this.fileData!=null)
                {
                    this.recId = result;
                    this.uploadFile();
                    this.recId='';
                    this.fileData=null;

                    const evt = new ShowToastEvent({
                    title: 'Success',
                    message: 'Recored Created Successfully',
                    variant: 'Success',
                    });
                    this.dispatchEvent(evt);
                }*/
                const evt = new ShowToastEvent({
                    title: 'Success',
                    message: 'Recored Created Successfully',
                    variant: 'Success',
                    });
                    this.dispatchEvent(evt);  
                    this.handleBackClick();              
            })
            .catch(error => {
                const evt = new ShowToastEvent({
                    title: 'Error',
                    message: 'Error :'+error,
                    variant: 'error',
                    });
                    this.dispatchEvent(evt);
                // Handle error
            });
}
else
{
   // alert('Missing Some Values, Enter and Save');
    const evt = new ShowToastEvent({
                    title: 'Error',
                    message: 'Fill Missing Fields and upload photo then Continue',
                    variant: 'error',
                    });
                    this.dispatchEvent(evt);
}

}


    handleSuccess(event) {
        /*
        const recordId = event.detail.id;
        console.log('Record Id:', recordId);
        this.recId=recordId;
          this.user='';
          this.customer='';
          this.duration='';
          this.time=null;
          this.visitDate='';
          this.notes=null;        
        if(this.recId!=null)
        {
            alert('Record Created Successfully');
            const event = new ShowToastEvent({
                title: 'Success',
                message: 'Record Created Successfully',
                variant: 'success',
            });
            this.dispatchEvent(event);
        this.uploadFile();
        }
        else
        {
            alert('Record Created problem');
        }
      */          
    }

connectedCallback() {
    console.log('customerName :'+this.customerName);
   // this.apiKey='AIzaSyCzZCEGMnji1Z8f1_MJz-NUGcNPFBWj8Tk';
   this.mapMarkers=[{
       location:{
           City:'Peddapuram',
           Country:'India'
       },
       icon:'custom:custom26',
       title:'Test Mapping'
   }];
   this.mylocationOnMap();




    
        navigator.geolocation.getCurrentPosition(
            (position) => {
                this.latitude = position.coords.latitude;
                this.longitude = position.coords.longitude;
            },
            (error) => {
                console.error(error);
               // this.showToast('Error', 'Error getting location.', 'error');
            }
        );
        this.currentDate = new Date().toLocaleString();
        console.log('this.currentDate : ',this.currentDate);
       


}
mylocationOnMap()
{
    if(navigator.geolocation)
    {
        navigator.geolocation.getCurrentPosition(position=>{
            var latval=position.coords.latitude;
            var longval=position.coords.longitude;
            console.log('latval :'+latval);
            console.log('longval :'+longval);
            this.location[{
                Latitude:latval,
                Longitude:longval
            }];
            this.lat=latval;
            this.lon=longval;
            this.markVar=[{
                location:{
                    Lattitude:latval,
                    Longitude:longval
                },
                title:'Current Location',
                icon:'custom:custom26'
            }];
        });
    }
}
 handleExistingCustomerClick() {
        this.showRecordForm = true;
        this.showButtons = false;
        this.isExistingCustomer = true;
        this.customerFieldType = 'Customer__c'; // Show lookup field
    }

    handleNonExistingCustomerClick() {
        this.showRecordForm = true;
        this.showButtons = false;
        this.isExistingCustomer = false;
        this.customerFieldType = 'Customer_Name__c'; // Show text field
    }

    handleBackClick() {
        this.showRecordForm = false;
        this.showButtons = true;
        this.isExistingCustomer = false;
        this.customer = '';
        this.user = '';
        this.duration = '';
        this.time = null;
        this.visitDate = '';
        this.notes = null;
        this.imageToSave = '';
        this.customerName='';
    }
}