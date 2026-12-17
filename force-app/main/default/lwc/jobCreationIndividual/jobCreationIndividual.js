import { LightningElement,track,api,wire } from 'lwc';
import getRouteList from '@salesforce/apex/jobCreationHelper.getRouteList';
import updateRecords from '@salesforce/apex/jobCreationHelper.updateRecords';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import createJob from '@salesforce/apex/jobCreationHelper.createJob';
import getUserInfo from '@salesforce/apex/jobCreationHelper.getUserInfo';

export default class JobCreationIndividual extends NavigationMixin(LightningElement)
{
@track jobWindow=true;
@track selectedItemName;
@track selectedItem;
@track selectedIdval;
@track routeId;
@track RouteIdsList = new Set();
@track routeIdList=[];
@track routeRecords;
@track allIds;

@track FleetX_Driver;
@track vehicleNumber;
@track Escorter;
@track FleetX_Gunmen;     
@track Loader_1;
@track Escorter2;
@track Driver_2;
@track Armed_Guard_2;
@track Loader_2;
@track scheduleDeparture= new Date().toISOString();

@track Mode;
@track Start_KM;
@track Time_in;
@track Number_of_Staff_in_vehicle;
@track End_KM;
@track Time_out;
@track isLoading=false;

@wire(getUserInfo)
wiredUserInfo({ error, data }) {
    if (data) {
        this.username = data.Name;
    } else if (error) {
        console.error(error);
    }
}
changeValues(event)
{
    var FieldLabel = event.target.name;
    console.log('67 FieldLabel :'+FieldLabel);
    const changedValue = event.target.value;
    console.log('69 changed changedValue :'+changedValue);
    switch(FieldLabel)
    {
    case 'FleetX_Driver': this.FleetX_Driver=changedValue; break;
    case 'vehicleNumber': this.vehicleNumber=changedValue; console.log('98 vehicleNumber :'+this.vehicleNumber); break;
    case 'Escorter': this.Escorter=changedValue; 
                    this.selectedRecord = changedValue; console.log('100 selectedRecord :'+this.selectedRecord);
                    break;
    case 'FleetX_Gunmen': this.FleetX_Gunmen=changedValue; break;
    case 'Loader_1': this.Loader_1=changedValue; break;
    case 'Escorter2': this.Escorter2=changedValue; break;
    case 'Driver_2': this.Driver_2=changedValue; break;
    case 'Armed_Guard_2': this.Armed_Guard_2=changedValue; break;
    case 'Loader_2': this.Loader_2=changedValue; break;
    case 'scheduleDeparture': this.scheduleDeparture=changedValue; break;

    case 'Mode': this.Mode=changedValue; break;
    case 'Start_KM': this.Start_KM=changedValue; break;
    case 'Time_in': this.Time_in=changedValue; break;
    case 'Number_of_Staff_in_vehicle': this.Number_of_Staff_in_vehicle=changedValue; break;
    case 'End_KM': this.End_KM=changedValue; break;
    case 'Time_out': this.Time_out=changedValue; break;
    }    
}
@track saveDisable=false;
fileUplaodChange(event) {
    this.isLoad = true;
    const file = event.target.files[0];
   // this.vehicleNumber = event.target.name;
    if (file) {
       // this.file = file;
        const reader = new FileReader();
        reader.onloadend = () => {
            this.resizeImage(file)
                .then((resizedImage) => {
                    if (!resizedImage) {
                        this.showToast('Error', 'Please select an image.', 'error');
                        return;
                    } else {
                        this.isLoad = false;
                        this.handleShowToast('Success','Image Selected Successfully ','success');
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
       // this.file = undefined;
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

                
                ctx.font = '24px Arial';
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.fillText(`Username: ${this.username}`, 10, canvas.height - 40);
                ctx.fillText(`Datetime: ${new Date().toLocaleString()}`, 10, canvas.height - 20);
                

                const resizedImage = canvas.toDataURL('image/jpeg', 0.7);
                this.imageToSave = resizedImage;
                resolve(resizedImage);
            };
        };
        reader.readAsDataURL(file);
    });
}
saveFXJob(event)
{
    this.isLoading=true;
    console.log('87 this.vehicleNumber :'+this.vehicleNumber);
    console.log('88 this.FleetX_Driver :'+this.FleetX_Driver);
    console.log('89 this.Escorter :'+this.Escorter);
    console.log('90 this.FleetX_Gunmen :'+this.FleetX_Gunmen);
    console.log('91 this.Loader_1 :'+this.Loader_1);
    console.log('92 this.Escorter2 :'+this.Escorter2);
    console.log('93 this.Driver_2 :'+this.Driver_2);
    console.log('94 this.Armed_Guard_2 :'+this.Armed_Guard_2);
    console.log('95 this.Loader_2 :'+this.Loader_2);
    console.log('96 this.scheduleDeparture :'+this.scheduleDeparture); // routeRecords
    if(this.routeRecords!=null)
    {
        console.log('100 this.routeRecords :'+this.routeRecords.length);
    }
    console.log('205 this.imageToSave :'+this.imageToSave);
    if(this.routeRecords!=null && this.scheduleDeparture!=null && this.FleetX_Driver!=null && this.Escorter!=null 
        && this.FleetX_Gunmen!=null && (this.vehicleNumber!=null || this.vehicleNumber!='') && this.imageToSave!=null)
    {
        
        
        createJob({
            FleetX_Driver :this.FleetX_Driver,
            vehicleNumber:this.vehicleNumber,
            Escorter:this.Escorter,
            FleetX_Gunmen:this.FleetX_Gunmen,     
            Loader_1:this.Loader_1,
            Escorter2:this.Escorter2,
            Driver_2:this.Driver_2,
            Armed_Guard_2:this.Armed_Guard_2,
            Loader_2:this.Loader_2,
            scheduleDeparture:this.scheduleDeparture,
            routeRecords:this.routeRecords,
            Mode: this.Mode,							
            Start_KM:this.Start_KM,
            Time_in:this.Time_in,
            Number_of_Staff_in_vehicle:this.Number_of_Staff_in_vehicle,
            End_KM:this.End_KM,
            Time_out:this.Time_out,
            blobData : this.imageToSave
        }).then(res=>{
            if(res!=null)
            {
                this.saveDisable=true;
                this.jobWindow=false;
                console.log('116 res:'+res.Name);
                this.handleShowToast('success','Job '+res.Name+' Created Successfully','success');
                this.handleSuccess(res.Id);
                this.clearFields();
            }
            else
            {
                this.handleShowToast('Error','Job Creation Error','error');
            }
            this.isLoading=false;
        }).catch(err=>{
            this.handleShowToast('Error','<==== > Error : '+err,'error');
            this.isLoading=false;
            // this.clearFields();
        });
    }
    else
    {
        console.log('Values MIssing');
        let msg = 'Select Vehicle and Route and All Mandatory Fields';
        this.handleShowToast('Error',msg,'error'); 
        this.isLoading=false;  
    }

} 
clearFields()
{
    this.FleetX_Driver=null;
    this.vehicleNumber=null;
    this.Escorter=null;
    this.FleetX_Gunmen =null;    
    this.Loader_1=null;
    this.Escorter2=null;
    this.Driver_2=null;
    this.Armed_Guard_2=null;
    this.Loader_2=null;
    this.scheduleDeparture= new Date().toISOString();
    this.routeRecords=null; 
    this.saveDisable=false; 
}   

connectedCallback()
{
    console.log('connected callback1');
}
navigateToListView() {
    console.log('navigateToListView');
    this[NavigationMixin.Navigate]({
        type: 'standard__objectPage',
        attributes: {
            objectApiName: 'FleetXJob__c', // Object API name
            actionName: 'home'
        }
    });
    console.log('navigateToListView 11');
}

handleLookupSelect(event) {
    const selectedItem = event.detail.rec;
    this.selectedItemName = selectedItem.val;
    var idval = selectedItem.text
    console.log('PARENT');
    console.log('selectedItemName :'+this.selectedItemName);
    console.log('idval :'+idval);
    this.selectedIdval = idval;
}

addRoute(event)
 {     
     console.log('Added routeId :'+this.routeId);
     console.log('Added selectedIdval :'+this.selectedIdval);

     this.routeIdList.push(this.routeId);
    //  this.RouteIdsList.add(this.routeId);
     this.RouteIdsList.add(this.selectedIdval);
     console.log('this.routeIdList :'+this.routeIdList);
     console.log('RouteIds List :'+Array.from(this.RouteIdsList));
     var temp = Array.from(this.RouteIdsList);
     console.log('temp :'+temp);
     console.log('temp 0:'+temp[0]);
     this.allIds = temp;
     console.log('All Ids :'+this.allIds);
     getRouteList({
         idList:temp
     }).then(res=>{
         if(res!=null)
         {
             console.log('Res :'+res[0].Name);             
             this.routeRecords=res;
         }
     }).catch(err=>{

     });
     this.routeId=null;
     
     const childComponent = this.template.querySelector('c-custom-lookup');
        if (childComponent) {
            childComponent.refreshData();
        }
 }
 closeModal(event)
{
    console.log('Close Mondal 1');
    this.spin=true;
    this.jobWindow=false;
    this.RouteIdsList.clear();
    this.routeIdList=[];
    this.routeRecords=[];

    this.FleetX_Driver=null;
    this.vehicleNumber=null;
    this.Escorter=null;
    this.FleetX_Gunmen =null;    
    this.Loader_1=null;
    this.Escorter2=null;
    this.Driver_2=null;
    this.Armed_Guard_2=null;
    this.Loader_2=null;
    this.scheduleDeparture=new Date().toISOString();

    console.log('Close Mondal');
    this.navigateToListView();
}
 handleSuccess(recId)
 {
     this.spin=true;
     //const recordId = event.detail.id;
    const recordId=recId;
    console.log('New record ID:', recordId);
     // if(((this.selectedIds.length>0 || this.selectedSIds.length>0) && this.assignedTo!='' && (this.assignedTo!=null)) || this.selectedLHIds.length>0)
     if(recordId!=null)
     {
         this.jobWindow=false;
         updateRecords({
             pickupIds:null,
             userId : null,
             shipIds:null,
             LHIds : null,
             fleetxJobId : recordId,
             routeIds: this.allIds
         }).then(result=>{
             if(result==true)
             {
                // window.alert('Job Created Successfully');
                 console.log('success');                                  
                 this.spin=false;
                 const evt = new ShowToastEvent({
                    title: 'Success',
                    message: 'Operation completed successfully.',
                    variant: 'success',
                });
                this.dispatchEvent(evt);
                // this.jobWindow=false;              
             }
             else
             {                                
                 console.log('failed result');
             }
         }).catch(error=>{
                 this.handleShowToast('Error','updation Failed','error');
                 console.log('fail update');
         });
         this.RouteIdsList.clear();
         this.routeIdList=[];
     }
     this.RouteIdsList.clear();
     this.routeIdList=[];
     this.routeRecords=[];
     this.jobWindow=false;
     this.navigateToListView();
 } 
 handleShowToast(title,msg,vari) {
        const event = new ShowToastEvent({
            title: title,
            message: msg,
            variant: vari
        });
        this.dispatchEvent(event);
    } 
}