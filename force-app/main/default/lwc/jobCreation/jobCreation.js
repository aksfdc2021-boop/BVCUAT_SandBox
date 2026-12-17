import { LightningElement,api,track,wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { updateRecord } from 'lightning/uiRecordApi';
import getPickups from '@salesforce/apex/jobCreationHelper.getPickups';
import getPickups1 from '@salesforce/apex/jobCreationHelper.getPickups1';

import getEscorterId from '@salesforce/apex/jobCreationHelper.getEscorterId';
// import assignPickups from '@salesforce/apex/jobCreationHelper.assignPickups';
import getShipments from '@salesforce/apex/jobCreationHelper.getShipments';
import getShipments1 from '@salesforce/apex/jobCreationHelper.getShipments1';
import getLinehauls from '@salesforce/apex/jobCreationHelper.getLinehauls'; // New Apex method
import getRouteList from '@salesforce/apex/jobCreationHelper.getRouteList';
import updateRecords from '@salesforce/apex/jobCreationHelper.updateRecords';
import createJob from '@salesforce/apex/jobCreationHelper.createJob';
import getUserInfo from '@salesforce/apex/jobCreationHelper.getUserInfo';
import getJob from '@salesforce/apex/jobCreationHelper.getJob';
import createJob1 from '@salesforce/apex/jobCreationHelper.createJob1';
import saveEditedJob from '@salesforce/apex/jobCreationHelper.saveEditedJob';
import getPickupsById from '@salesforce/apex/jobCreationHelper.getPickupsById';

import updateRouteOnPLD from '@salesforce/apex/jobCreationHelper.updateRouteOnPLD';
import getTodayRoutesList from '@salesforce/apex/jobCreationHelper.getTodayRoutesList';

import getReAssignPickupRecords from '@salesforce/apex/jobCreationHelper.getReAssignPickupRecords'; // getReAssignShipmentRecords
import getReAssignShipmentRecords from '@salesforce/apex/jobCreationHelper.getReAssignShipmentRecords'; 

import updateRouteAirportCheckBox from '@salesforce/apex/jobCreationHelper.updateRouteAirportCheckBox'; 

import getVehicleDetails from '@salesforce/apex/jobCreationHelper.getVehicleDetails';
import getSelectedRoute from '@salesforce/apex/jobCreationHelper.getSelectedRoute';
import savePhoto from "@salesforce/apex/FleetxJobsListHelper.savePhoto";

import getShipment from '@salesforce/apex/jobCreationHelper.getShipment';

export default class JobCreation extends LightningElement {
    
    @track hubCity;
    @track cardtitle;
    @track selectedButtonLabel;
   // selectedOption = 'Pickup';
    selectedOption = 'Linehaul'; 
    @track selectedUser;
    @track selectedAc;
    draftValues=[];
    @track isChecked = false;
    @track assignedTo;
    @track customer;
    @track allPickups;
    @track placeholderText = "Search Vehicles";
    @track allShipments;
    @track allLinehauls; // Property to store Linehaul records

    @track selectedIds = [];
    @track selectedSIds = [];
    @track selectedLHIds = [];
    @track isPickup=true;
    @track jobWindow=false;
    @track pickupWindow=false;
    @track shipmentWindow=false;
    @track linehaulWindow = false; // Flag to control visibility of Linehaul section
    @track escorterId;
    @track buttonTitle='Assign';
    @track spin=false;
    @track routeId;
    @track routeIdList=[];
    @track RouteIdsList = new Set();
    @track routeRecords;
    @track allIds;

    @track selectedItemName;
    @track selectedIdval;

     @track isImageUploaded = false;
     @track uploadedMessage='';
     @track isLoad = false;
     @track imageToSave;
     @track selectedRecord;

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
// for edit



    @track Mode;
    @track Start_KM;
    @track Time_in;
    @track Number_of_Staff_in_vehicle;
    @track End_KM;
    @track Time_out;

    @track assignActive=true;
    @track activeButton='custom-button-active';
    @track activeButton1='custom-button-off';
    @track jobId;
    @track Options=[];
    @track transportTypeOptions=[];
    @track checkkBOxRadio='checkbox';
    @track selectedTRansportType='Vehicle';
    @track vehicleShowWindow=true;
    @track showPrivateVehicle=false;
    @track privateVehicleNumber;
    @track showEscorter=false; 

    @track showRouteList=false;
    @track showrouteTable=false;
    @track TodayPickupRouteList;
    @track selectedRouteNameForJob;
    @track showSetRoute=false;
    @track showMainWindow=true;

    @track outDriver;
    @track outDriver2;
    @track outGunmen;
    @track outGunmen2;

    @track outsideVeh=false;
    @track FilteredEscorter;
    @track allcheck=false;
    @track walkingJob=false;
    @track routeRecordSelected;
    @track CreatedjobRecordId;
    @track showFileWindow=false;

// job Photo functionality added

closeWindow()
{
    this.showFileWindow=false;
}
// added starts here
get acceptedFormats() {
        return ['.png','.jpg','.jpeg'];
    }
uploadJobPhoto(event) {
    console.log('138');
        this.isLoad = true;
        const file = event.target.files[0];
        let jobName = event.target.name;
        if (file) {
            this.file = file;
            const reader = new FileReader();
            reader.onloadend = () => {
                this.resizeSBImage(file)
                    .then((resizedImage) => {
                        this.uploadSBImage(resizedImage,jobName);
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

    // added upto here

    async uploadSBImage(resizedImage,jobName) {
        console.log('163');
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await savePhoto({ 
                fileData: resizedImage,
                LinkedrecordId : jobName,
                FileName :'Fleetx Job Photo'
            }).then((result) => {
                console.log('173');
                //this.isLoad = false;
                if(result){
                    this.showToast('Success', 'Fleetx Job Photo Uploaded Successfully', 'success');
                }else{
                    this.showToast('Error', 'Fleetx Job Photo Not Uploaded', 'error');
                }
            }).catch((error) => {
                this.showToast('Alert', 'Error in uploading Fleetx Job Photo', 'warning');
            }).finally(() => {
               // this.isLoad = false;
            });

    }

    async resizeSBImage(file) {
        console.log('188');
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
 showToast(title, message, variant, mode) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant,
            mode: mode
        });
        this.dispatchEvent(evt);
}
// upto here Job Photo Functionality
createJobUpdated(event)
{
 this.showRouteList=true;
 this.showrouteTable=true;
 this.getTodayPickupRecords();
}
showroutesOptions=false;
// getting today Pickups with Routes and without Job
getTodayPickupRecords()
{
    getTodayRoutesList().then(res=>{
        this.showroutesOptions = res!=null&&res!=''?true:false;
        if(res!=null)
        {
            this.TodayPickupRouteList = res;
            console.log('All routes Found :'+JSON.stringify(this.TodayPickupRouteList));
            console.log('138 Id :'+JSON.stringify(res));        
        }
        else
        {
           this.handleShowToast('info','Route Assigned Pickups Not Found','info'); 
        }
    }).catch(error=>{
       // this.handleShowToast('Error','Failed to Load Pickups','error');
    });
}
getTodayPickupRecordsbyName(event)
{
    console.log('258');
    let name = event.target.value;
    console.log('258 name:'+name);
    if(name.length>0)
    {
       getTodayRoutesList({
        name : name
        }).then(res=>{
            this.showroutesOptions = res!=null&&res!=''?true:false;
            if(res!=null)
            {
                this.TodayPickupRouteList = res;
                console.log('All routes Found :'+JSON.stringify(this.TodayPickupRouteList));
                console.log('138 Id :'+JSON.stringify(res));
                if(res=='')
                {
                   this.handleShowToast('info','Routes  Not Found1','info');  
                }
            }
            else
            {
            this.handleShowToast('info','Routes  Not Found','info'); 
            }
        }).catch(error=>{
        // this.handleShowToast('Error','Failed to Load Pickups','error');
        }); 
    }
    else
    {
        this.getTodayPickupRecords();
    }
    /*
    
    */
}

@track depTime;
@track arvlTime;
@track showDates=false;
@track ships;
@track DEl_ES;
routeSelect(event)
{
    this.depTime=0;
    this.arvlTime=0;
    let RouteName = event.target.value;
    let changedValue = event.target.checked;
    console.log('558 Radio changed changedValue :'+changedValue);
    console.log('Selected RouteName:', RouteName);
    this.selectedRouteNameForJob = RouteName;
    getSelectedRoute({
        RounteName:RouteName
    }).then(res=>{
        this.routeRecordSelected = res;
        console.log('165 this.routeRecordSelected : '+JSON.stringify(this.routeRecordSelected ));
        getShipment({
                RounteName : RouteName
            }).then(results=>{
                console.log('332 res :'+JSON.stringify(results));
                if(results!=null && results!='')
                {
                    this.ships = results;
                    this.DEl_ES = this.ships.Delivery_Route_Assigned_To__c;
                }
                else
                {
                   this.showToast('Error', 'No Shipments found Have Delivery Route Assigned', 'error'); 
                }
                
            }).catch(errors=>{

            });
        if(this.routeRecordSelected.Pre_Scheduled_departure_time__c!=null && this.routeRecordSelected.Pre_Scheduled_Arrival_time__c!=null)
        {
            this.showDates=true;
            this.calculateTime('dep',this.routeRecordSelected.Pre_Scheduled_departure_time__c);
            this.calculateTime('arv',this.routeRecordSelected.Pre_Scheduled_Arrival_time__c);
            
        }
        else
        {
            this.showDates=false;
        }
        

    }).catch(err=>{

    });
    // routeRecordSelected

}

calculateTime(type,Value)
{
    console.log('181');
    const milliseconds = Value;
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    console.log('187 hours:'+hours);
    switch(type)
    {
        
        case 'dep':this.depTime = `${hours}:${minutes}:${seconds}`; console.log('190 this.depTime:'+this.depTime); break;
        case 'arv':this.arvlTime = `${hours}:${minutes}:${seconds}`; console.log('190 this.arvlTime:'+this.arvlTime); break;
    }
    console.log('194 this.depTime:'+this.depTime);
    
}

closeShowRoutes()
{
    this.showRouteList=false; 
    this.showrouteTable=false;
    this.showJobWindow=false;
    this.outDriver = null;
    this.outDriver2=null;
    this.outGunmen = null;
    this.outGunmen2=null;
    this.outsideVeh = false;
    this.vehicleNumber = null; 
    this.clearAllFields();	   
}
nextScreen(event)
{

    console.log('Job Cretes method this.selectedRouteNameForJob:'+this.selectedRouteNameForJob);
    if(this.selectedRouteNameForJob==null)
    {
        this.showToast('Error', 'Please select Route to Continue', 'error');
    }
    else
    {
        this.showrouteTable=false;
        this.showJobWindow=true;

    }
}
handleChangeTransportType(event)
{
  console.log('94 handleChangeTransportType');
  let changedOption = event.detail.value;
  console.log('changedOption :'+changedOption);
  this.selectedTRansportType = changedOption;
  this.vehicleShowWindow = changedOption=='Vehicle'?true:false;
  console.log("vehicleShowWindow :"+this.vehicleShowWindow);
  this.clearFields();

} 

handleAssignControl(event)
{
    this.activeButton='custom-button-active';
    this.activeButton1='custom-button-off';
    this.assignActive=true;
    let temp=[];
    this.checkkBOxRadio='checkbox';
    for(let i=0;i<this.options.length;i++)
        {
            if(this.options[i].label!='Linehaul')
                {
                    temp.push({ label:this.options[i].label,  value:this.options[i].value });
                }
        }
        temp.push({ label:'Linehaul', value:'Linehaul'});
        
    this.options=temp;
    console.log('89 temp :'+this.temp) ;

    console.log('98 this.options :'+JSON.stringify(this.options)) ;
    this.getPickupRecords();
    this.getShipmentRecords();
}
handleReAssignControl(event)
{
    this.checkkBOxRadio='radio';
    this.activeButton='custom-button-off';
    this.activeButton1='custom-button-active'; 
    // this.assignActive=false;  
    console.log('95 assignActive :'+this.assignActive) ;

    console.log('106 Options :'+this.options.length);
    let temp=[];
    for(let i=0;i<this.options.length;i++)
        {
            if(this.options[i].label!='Linehaul')
                {
                    temp.push({
                        label:this.options[i].label,
                        value:this.options[i].value
                    });
                }
        }
        // this.selectedOption='Pickup';
        this.options= temp;
        console.log('119 Options :'+JSON.stringify(this.options));
        this.getReAssignPickupRecords();
        this.getReAssignShipmentRecords();        
}
    @wire(getUserInfo)
    wiredUserInfo({ error, data }) {
        if (data) {
            this.username = data.Name;
        } else if (error) {
            console.error(error);
        }
    }
vehiclechange(event)
{
    let outVehicle = event.detail.checked;
    this.showPrivateVehicle = outVehicle;
    console.log('107 vehiclechange-----');
    console.log('107 vehiclechange outVehicle----- '+outVehicle);
    if(outVehicle==false)
    {
        this.privateVehicleNumber='';
    }
    else
    {
        this.vehicleNumber='';
    }
}    
changeValues(event)
{
    this.sd=null;
    var FieldLabel = event.target.name;
    console.log('67 FieldLabel :'+FieldLabel);
    const changedValue = event.target.value;
    console.log('69 changed changedValue :'+changedValue);

        
    switch(FieldLabel)
    {
    case 'FleetX_Driver': 
        if(changedValue!='')
            {
        this.FleetX_Driver=changedValue; 
        }
        break;
    case 'vehicleNumber': this.vehicleNumber=changedValue; 
                        console.log('98 vehicleNumber :'+this.vehicleNumber); 
                        this.FetchVehicleDetails();
                        break;
    case 'Escorter': this.Escorter=changedValue; 
                    this.selectedRecord = changedValue; console.log('100 selectedRecord :'+this.selectedRecord);
                    break;
    case 'FleetX_Gunmen': this.FleetX_Gunmen=changedValue; break;
    case 'Loader_1': this.Loader_1=changedValue; break;
    case 'Escorter2': this.Escorter2=changedValue; break;
    case 'Driver_2': this.Driver_2=changedValue; break;
    case 'Armed_Guard_2': this.Armed_Guard_2=changedValue; break;
    case 'Loader_2': this.Loader_2=changedValue; break;
    case 'PvtVehicleNumber': this.privateVehicleNumber=changedValue; break;
    case 'scheduleDeparture': this.scheduleDeparture=changedValue;break;
    case 'Mode': this.Mode=changedValue; break;
    case 'Start_KM': this.Start_KM=changedValue; break;
    case 'Time_in': this.Time_in=changedValue; break;
    case 'Number_of_Staff_in_vehicle': this.Number_of_Staff_in_vehicle=changedValue; break;
    case 'End_KM': this.End_KM=changedValue; break;
    case 'Time_out': this.Time_out=changedValue; break;

    case 'outDriver': this.outDriver=changedValue; break;
    case 'outDriver2': this.outDriver2=changedValue; break;
    case 'outGunmen': this.outGunmen=changedValue; break;
    case 'outGunmen2': this.outGunmen2=changedValue; break;

    }   
}

FetchVehicleDetails()
{ console.log('294 FetchVehicleDetails vehicleNumber :'+this.vehicleNumber); 
    if(this.vehicleNumber!=null && this.vehicleNumber!='')
    { console.log('296 vehicleNumber :'+this.vehicleNumber); 
        getVehicleDetails({
            vehId : this.vehicleNumber
        }).then(res=>{
            console.log('294 Vehicle Details :'+JSON.stringify(res));
            this.outGunmen= res.Outside_Gunmen__c;
            this.outGunmen2 = res.Vendor_Gunmen1__c;
            this.outDriver = res.Outside_Driver__c;
            this.outDriver2 =res.Vendor_Driver1__c;
            this.outsideVeh = res.Outside_Vehicle__c;

        }).catch(err=>{

        });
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
    @track draUser;
changeDRValue(event)
{
    const selectedValue = event.detail.value;
    // get first value from array
    this.draUser = Array.isArray(selectedValue) ? selectedValue[0] : selectedValue;
    console.log('629 User Id:', this.draUser);
}
updateDRouteAssigned(event)
{
    console.log('633 this.draUser :'+this.draUser);
    console.log('633 this.selectedSIds :'+this.selectedSIds);
    if(this.draUser!=null && this.draUser!='' && this.selectedSIds!=null)
    {
        console.log('Updatinggggg');
        this.spin=true;
        this.updateShipments();
    }
    else
    {
      this.handleShowToast('error','Select User and Update','error');  
    }
}
updateShipments() {
    const promises = [];

    this.selectedSIds.forEach(recordId => {
        const fields = {
            Id: recordId,
            Delivery_Route_Assigned_To__c: this.draUser // User Id
        };
        const recordInput = { fields };
        promises.push(updateRecord(recordInput));
    });

    Promise.all(promises)
        .then(() => {
            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Success',
                    message: 'All records updated successfully',
                    variant: 'success'
                })
            );
        this.spin=false;
        this.saveDisable=true;
        this.showSetRoute=false;
        this.routeRecords=null;
        this.clearAllFields();

        })
        .catch(error => {
            this.handleShowToast('error',error,'error');
            console.error('Error:', error);
            this.spin=false;
        });
}

saveNewFXJob(event)
{
    if(this.selectedButtonLabel=='Airport Route Assign')
    {
        if(this.routeRecords!=null)
        {
            updateRouteAirportCheckBox({
                routeRecords : this.routeRecords
            }).then(result=>{
                console.log('573 result:'+result);
                if(result=='success')
                {
                    this.handleShowToast('success','Route Available for Job Creation','success');
                    this.saveDisable=true;
                    this.showSetRoute=false;
                    this.routeRecords=null;
                    this.clearAllFields();
                }
                else
                {
                    this.handleShowToast('error','Route Updation Failed','error');
                }
            }).catch(error=>{

            })
        }
        else{
            this.handleShowToast('error','Select route and Continue','error');
        }

    }
    else
    {
        console.log('328 this.routeRecords :'+this.routeRecords); // routeRecords 
        console.log('328 this.selectedIds :'+this.selectedIds); // routeRecords 
        console.log('328 this.selectedOption :'+this.selectedOption); // routeRecords 
            console.log('394 this.selectedIds :'+ this.selectedIds);
            console.log('394 this.selectedSIds :'+ this.selectedSIds);
            console.log('394 this.selectedLHIds :'+ this.selectedLHIds); 
            let seletedIdList;
            if(this.selectedIds.length>0)  
            {
                seletedIdList =  this.selectedIds;
            }
            if(this.selectedSIds.length>0)  
            {
                seletedIdList =  this.selectedSIds;
            }
            if(this.selectedLHIds.length>0)  
            {
                seletedIdList =  this.selectedLHIds;
            }        

        if(seletedIdList!=null && this.routeRecords!=null)
        {
            updateRouteOnPLD({
            selectedIds : seletedIdList,
            routeRecords : this.routeRecords,
            selectedOption : this.selectedOption
                }).then(res=>{
                console.log('335 res:'+res);
                    if(res=='success')
                    {
                        this.saveDisable=true;
                        this.showSetRoute=false;
                        this.routeRecords=null;
                        this.clearAllFields();
                        this.handleShowToast('success','Route Updated  Successfully','success');
                    }
                    else
                    {
                        this.handleShowToast('error','Updation Error :'+res,'error');
                    }
                }).catch(err=>{
                console.log('337 Error :'+err);
                });
        }
        else{
            console.log('334 777777777 Error :');
            this.handleShowToast('error','Missing Values','error');
        }
    }

}

clearAllFields()
{
    this.allShipments=null;
    this.allPickups=null;
    this.assignedTo=null;
    this.customer=null;
    this.selectedLHIds=[];
    this.selectedIds = [];
    this.selectedSIds=[];
    this.getPickupRecords();
    this.getShipmentRecords(); 
    this.getLinehaulRecords();               
    this.selectedUser='';
    this.selectedAc='';  
    this.spin=false;
    this.showPrivateVehicle=false;
    this.privateVehicleNumber='';
   // this.assignActive=false;
    this.jobWindow=false;
    this.outDriver = null;
    this.outDriver2=null;
    this.outGunmen = null;
    this.outGunmen2=null;
    this.outsideVeh = false;
    this.vehicleNumber = null;
    this.Start_KM=null;
}

saveFXJob(event)
{
    if (this.isButtonDisabled) {
        // Prevent multiple execution if the button is already disabled
        console.log("Save button is already disabled. Preventing duplicate clicks.");
        return;
    }
    console.log('Starting Save Job process...');    
    console.log('87 this.vehicleNumber :'+this.vehicleNumber);
    console.log('88 this.FleetX_Driver :'+this.FleetX_Driver);
    console.log('89 this.Escorter :'+this.Escorter);
    console.log('90 this.FleetX_Gunmen :'+this.FleetX_Gunmen);
    console.log('91 this.Loader_1 :'+this.Loader_1);
    console.log('92 this.Escorter2 :'+this.Escorter2);
    console.log('93 this.Driver_2 :'+this.Driver_2);
    console.log('94 this.Armed_Guard_2 :'+this.Armed_Guard_2);
    console.log('95 this.Loader_2 :'+this.Loader_2);
    console.log('95 this.Start_KM :'+this.Start_KM);
    console.log('95 this.End_KM :'+this.End_KM);
    console.log('95 this.privateVehicleNumber :'+this.privateVehicleNumber);
    console.log('96 this.scheduleDeparture :'+this.scheduleDeparture); 
    console.log('96 this.routeRecords :'+this.routeRecords); // routeRecords


    if(this.routeRecords!=null)
    {
        console.log('100 this.routeRecords :'+this.routeRecords.length);
    }
    console.log('205 this.imageToSave :'+this.imageToSave); // removed this.routeRecords!=null

    console.log('478 vehicleShowWindow:'+this.vehicleShowWindow);
    /*
    if(this.selectedRouteNameForJob!=null && 
        this.scheduleDeparture!=null && 
        (this.FleetX_Driver!=null || this.vehicleShowWindow==false) && this.Escorter!=null && 
        (this.Start_KM!=null || this.vehicleShowWindow==false)  && 
        this.FleetX_Gunmen!=null && ((this.vehicleNumber!=null || this.vehicleNumber!='') || this.vehicleShowWindow==false ))
        */
        /*
    if(this.selectedRouteNameForJob!=null && this.scheduleDeparture!=null && 
        (this.FleetX_Driver!=null || this.outDriver!=null || this.vehicleShowWindow==false) && this.Escorter!=null && 
        (this.Start_KM!=null || this.vehicleShowWindow==false)  && 
        (this.FleetX_Gunmen!=null || this.outGunmen!=null) && ((this.vehicleNumber!=null || this.vehicleNumber!='') || this.vehicleShowWindow==false )) */
        console.log('570 this.selectedTRansportType :'+this.selectedTRansportType); 
    if(this.selectedTRansportType=='Walk-in')
    {
        if(this.vehicleShowWindow==false && this.Escorter!=null && this.selectedRouteNameForJob!=null && this.FleetX_Gunmen!=null)  
        {
            this.proceedsToSaveJob();        
        }
        else
        {
            this.showError('Fill Mandatory Fields and Continue');
        }
    }
    else
    {
        if(this.outsideVeh==true)
        {
            if(this.vehicleShowWindow==true && this.Start_KM!=null &&  this.selectedRouteNameForJob!=null && this.Escorter!=null && 
                (this.vehicleNumber!=null && this.vehicleNumber!='') &&  
                (this.outDriver!=null && this.outDriver!='') && (this.outGunmen!=null && this.outGunmen!=''))
            {   
                this.proceedsToSaveJob(); 
            }
            else{
                this.showError('Fill Missing Fileds and Continue');
            }
        }
        else
        {
            console.log('86666666 this.Escorter :'+this.Escorter+' DEl_ES :'+this.DEl_ES)
            if(this.vehicleShowWindow==true && 
               this.Start_KM!=null &&  
               this.selectedRouteNameForJob!=null &&
               (this.vehicleNumber!=null && this.vehicleNumber!='') && 
               this.FleetX_Driver!=null && 
               this.FleetX_Gunmen!=null && 
               (this.Escorter!=null || this.DEl_ES!=null )  )
            {
                this.proceedsToSaveJob();
            }
            else{
                this.showError('Fill All Missing Valaues and Continue');
            }
        }
    }
} 
showError(msg)
{
        console.log('Values MIssing');
        this.handleShowToast('Error',msg,'error');  
        this.isButtonDisabled = false; 
}

proceedsToSaveJob()
{
    this.isButtonDisabled=true;
        const utcDate = new Date(this.scheduleDeparture);
                    // Adjust for the IST offset (+5:30)
                    // const istDate = new Date(utcDate.getTime() + (5 * 60 + 30) * 60 * 1000);
                    const istDate = new Date(utcDate.getTime());
        console.log('181 changed istDate :'+istDate);
                const year = istDate.getFullYear();
                    const month = String(istDate.getMonth() + 1).padStart(2, '0');
                    const day = String(istDate.getDate()).padStart(2, '0');
                    const hours = String(istDate.getHours()).padStart(2, '0');
                    const minutes = String(istDate.getMinutes()).padStart(2, '0');
                    const seconds = String(istDate.getSeconds()).padStart(2, '0');
                    let dt = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
            console.log('189 changed dt :'+dt);    
        this.saveDisable=true;
       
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
            scheduleDeparture:dt,
            routeRecords:this.routeRecords,
            Mode: this.Mode,							
            Start_KM:this.Start_KM,
            Time_in:this.Time_in,
            Number_of_Staff_in_vehicle:this.Number_of_Staff_in_vehicle,
            End_KM:this.End_KM,
            Time_out:this.Time_out,
            blobData : this.imageToSave,
            pvtVehicleNumber : this.privateVehicleNumber,
            RouteName : this.selectedRouteNameForJob,
            outDri : this.outDriver,
            outDri2 : this.outDriver2,
            outGunMen : this.outGunmen,
            outGunMen2 : this.outGunmen2,
            DEl_ES : this.DEl_ES
        }).then(res=>{
            console.log('648 res:'+res);
            if(res!=null)
            {   
                console.log('650 res:'+JSON.stringify(res));             
                let resString = JSON.stringify(res);
                let createdJob;
                let mes;
                let fleetJobs = Object.entries(res).map(([key, value]) => {
                    createdJob = value;
                    mes = key;
                return { key: key, ...value  };
                });
                console.log('650 createdJob:'+createdJob);
                console.log('650 mes:'+mes);

                if (resString.toLowerCase().includes('success')) {
                console.log('651 createdJob:'+JSON.stringify(createdJob));
                    this.saveDisable=true;
                    this.handleShowToast('success','Job '+createdJob.Name+' Created Successfully','success');
                    console.log('654 =====> ShipIds :'+this.selectedSIds);
                    this.outDriver = null;
                    this.outDriver2=null;
                    this.outGunmen = null;
                    this.outGunmen2=null;
                    this.outsideVeh = false;
                    this.vehicleNumber = null;
                    this.closeShowRoutes();
                    this.gotoParent();
                    this.handleSuccess(createdJob.Id);
                    this.CreatedjobRecordId = createdJob.Id;
                    this.showFileWindow=true;
                    this.selectedTRansportType = 'Vehicle';
                    this.vehicleShowWindow=true;
                }
                else
                {
                    this.handleShowToast('Error','Error '+mes,'error');
                }

                /*


                */
            }
            else
            {
                this.handleShowToast('Error','Job Creation Error','error');
                this.isButtonDisabled=false;
            }
            
        }).catch(err=>{
            this.handleShowToast('Error','Error : '+err,'error');
            }).finally(() => {
            
            this.isButtonDisabled = false;

        });
}


gotoParent() 
{
        // Create and dispatch a custom event
        const myEvent = new CustomEvent('savejob', {
            detail: { res: true }
        });
        this.dispatchEvent(myEvent);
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
    this.Mode =null;
    this.Start_KM =null;
    this.Time_in =null;
    this.Number_of_Staff_in_vehicle=null;
    this.End_KM =null;
    this.Time_out=null;
    this.outsideVeh=false;    
    this.isDisabled=false;
    
}   
@track isDisabled=false;
 addRoute(event)
 {     
     console.log('Added routeId :'+this.routeId);
     console.log('Added selectedIdval :'+this.selectedIdval);
     this.routeIdList.push(this.routeId);
    //  this.RouteIdsList.add(this.routeId);
    this.RouteIdsList.clear();
     this.RouteIdsList.add(this.selectedIdval);
     console.log('this.routeIdList :'+this.routeIdList);
     console.log('RouteIds List :'+Array.from(this.RouteIdsList));
     var temp = Array.from(this.RouteIdsList);
     temp = temp.slice(-1);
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
             this.isDisabled=true;
         }
     }).catch(err=>{

     });
     this.routeId=null;



    const childComponent = this.template.querySelector('[data-id="overview"]');
       // const childComponent = this.template.querySelector('c-custom-lookup');
      console.log('365 :'+childComponent);
        if (childComponent) {
           // childComponent.refreshData();
        }
        
 }


 changeroute(event)
 {
     console.log('Changed routeId :'+event.target.value);
     this.routeId=event.target.value;
 }
handleChangePlaceholder(event) {
        this.placeholderText = "Search Vehicles"; // Change this to whatever new placeholder you want
    }

getShipmentRecords()
{
    getShipments1().then(res=>{
        if(res!=null)
        {            
            this.allShipments = res;
            for(let i=0;i<this.allShipments.length;i++)
            {
                this.allShipments.isSelected=false;
            }
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
            if(res[0].Destination_Address_Name__c==null)
            {
                console.log('Destination_Address_Name__r.Name :'+res[0].Destination_Address_Name__c);
            }
            else
            {
                console.log('Destination_Address_Name__r.Name :'+res[0].Destination_Address_Name__c);
                console.log('Destination_Address_Name__r.City__c :'+res[0].Destination_Address_Name__r.City__c);
            }
        }
        else
        {
           // this.handleShowToast('Error','Failed to Load Pickups','error'); 
        }
    }).catch(error=>{
        // this.handleShowToast('Error','Failed to Load Pickups','error');
    });
}
getReAssignShipmentRecords()
{
    getReAssignShipmentRecords().then(res=>{
        if(res!=null)
        {
            this.allShipments = res;
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
            if(res[0].Destination_Address_Name__c==null)
            {
                console.log('Destination_Address_Name__r.Name :'+res[0].Destination_Address_Name__c);
            }
            else
            {
                console.log('Destination_Address_Name__r.Name :'+res[0].Destination_Address_Name__c);
                console.log('Destination_Address_Name__r.City__c :'+res[0].Destination_Address_Name__r.City__c);
            }
        }
        else
        {
           // this.handleShowToast('Error','Failed to Load Pickups','error'); 
        }
    }).catch(error=>{
        // this.handleShowToast('Error','Failed to Load Pickups','error');
    });
}
getLinehaulRecords() {
    console.log('inside getLinehaulRecords');
    console.log('inside getLinehaulRecords Search Text :'+this.customer);
        getLinehauls({
            searchText : this.customer
        }).then(res => {
            if (res) {
                this.allLinehauls = res;
                // Logging statements...
            } else {
                this.handleShowToast('Error', 'Failed to Load Linehauls', 'error');
            }
        }).catch(error => {
            this.handleShowToast('Error', 'Failed to Load Linehauls', 'error');
        });
    }
jobSave(event)
{
    this.spin=true;
}    
getPickupRecords()
{
    getPickups1().then(res=>{
        if(res!=null)
        {
            this.allPickups = res;
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
            if(res[0].Pickup_Route_Number__c==null)
            {
                console.log('Pickup_Route_Number__r.Name :'+res[0].Pickup_Route_Number__c);
            }
        }
        else
        {
           // this.handleShowToast('Error','Failed to Load Pickups','error'); 
        }
    }).catch(error=>{
       // this.handleShowToast('Error','Failed to Load Pickups','error');
    });
}
getReAssignPickupRecords()
{
    console.log('400 getReAssignPickupRecords');
     getReAssignPickupRecords().then(res=>{
        console.log('402 getReAssignPickupRecords :res'+res);
        if(res!=null)
        {
            this.allPickups = res;
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
            if(res[0].Pickup_Route_Number__c==null)
            {
                console.log('Pickup_Route_Number__r.Name :'+res[0].Pickup_Route_Number__c);
            }
        }
        else
        {
           // this.handleShowToast('Error','Failed to Load Pickups','error'); 
        }
    }).catch(error=>{
       // this.handleShowToast('Error','Failed to Load Pickups','error');
    });   
}


getPickupRecordsById()
{
    console.log('pickup By Id :'+this.customer);
    getPickups({searchkey:this.customer}).then(res=>{
        if(res!=null)
        {
            this.allPickups = res;
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
            if(res[0].Pickup_Route_Number__c==null)
            {
                console.log('Pickup_Route_Number__r.Name :'+res[0].Pickup_Route_Number__c);
            }
        }
        else
        {
            console.log('Pickup getting Error by Search Customer');
         //  this.handleShowToast('Error','Failed to Load Pickups','error'); 
        }
    }).catch(error=>{
       // this.handleShowToast('Error','Failed to Load Pickups','error');
    });
}

getShipmentRecordsId()
{
    console.log('874 inside GetShipment By FilteredEscorter');
    console.log('875 FilteredEscorter :'+this.FilteredEscorter);
    getShipments({searchkey:this.FilteredEscorter}).then(res=>{
        if(res)
        {
            this.allShipments = res;
            for(let i=0;i<this.allShipments.length;i++)
            {
                this.allShipments.isSelected=false;
            }            
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
            console.log('882 res :'+JSON.stringify(res));
        }
        else
        {
            console.log('885 not records');
           this.handleShowToast('Error','Failed to Load Shipments','error'); 
        }
    }).catch(error=>{
        console.log('889 error while performing Operation');
        this.handleShowToast('Error','Failed to Load Shipments','error');
    });
}


changeValue(event)
{
    console.log('inside changeValue method');
    const inputValue = event.target.value;
        console.log('Input Value:', inputValue);       
        const inputName = event.target.name;
        console.log('Input Name:', inputName);
        this.customer = inputValue;
        if(this.customer==''){
            console.log('empty');
            
            }
        /*
        if(inputName=='assignedTo')
        {
            this.assignedTo = inputValue;
            this.escorterId=inputValue;
        }
        console.log('assignedTo :'+this.assignedTo);        
        if(this.assignedTo=='')
        {
            console.log('empty');
        }    
        */    
        if(inputName=='customer' && this.selectedOption=='Pickup' && this.customer!='')
        {
            console.log('searching for pickups customer');
            this.allPickups=null;
           // this.customer = inputValue;
            this.getPickupRecordsById();
        }  

        if(inputName=='FLNumber' && this.selectedOption=='Linehaul' && this.customer!='')
        {
            console.log('searching for Linehaul ');
            this.allLinehauls=null;
           // this.customer = inputValue;
            this.getLinehaulRecords();
        } 

        if(inputName=='ssn' && this.selectedOption=='Delivery' && this.customer!='')
        {
            console.log('searching for Shipment customer');
            this.allShipments=null;
            this.FilteredEscorter = inputValue;
            this.getShipmentRecordsId();
        }                   
        if(this.customer=='')
        {
            console.log('944 Customer CLeared ');
                this.getPickupRecords();
                this.getShipmentRecords(); 
                this.getLinehaulRecords();
        }
}
onUpdate(event)
{
    console.log('557 on updated');
    this.spin=true;
}
handleEditSuccess(event)
{
    this.spin=false;
    this.jobWindow=false;
    console.log('605 JOBS ID :'+this.jobId);
    this.handleSuccess(this.jobId);
    this.jobId=null;
    this.handleShowToast('success','Job Updated Successfully','success');

}

handleSelectAllShipments(event)
{    
    let changedValue = event.target.checked; 
    console.log('977 changedValue:'+changedValue);
    if(changedValue==true)
    {
        console.log('980 Checked :'+changedValue);
       // this.shipmentsSelectionBox(changedValue);

    }
    else{
        console.log('981 UnChecked :'+changedValue);
    }
     this.shipmentsSelectionBox(changedValue);
}

shipmentsSelectionBox(checkedValue)
{
    console.log('992 shipmentsSelectionBox');
    if(this.allShipments!=null && this.allShipments!='')
    {
        console.log('995 shipmentsSelectionBox A');
        for(let i=0;i<this.allShipments.length;i++)
        {                        
            this.allShipments[i].isSelected=checkedValue;
            if(checkedValue==true)
            {
                this.selectedSIds.push(this.allShipments[i].Id); 
                console.log('995 Added');
                console.log('995 this.allShipments[i].isSelected C :'+this.allShipments[i].isSelected);
            }
            else
            {
                console.log('995 Removed');
                this.selectedSIds = [];
                console.log('995 this.allShipments[i].isSelected C :'+this.allShipments[i].isSelected);
            }
        }      
    }
    console.log('1008 selected Shipments Ids :'+this.selectedSIds.length);
}
handlecheckbox(event)
{
    let  changedValue;
    let selectedId;
    if(this.checkkBOxRadio=='checkbox')
    {
        changedValue = event.target.checked;
        console.log('558 checkbox changed changedValue :'+changedValue);
       // selectedId = event.target.dataset.recordId;
        selectedId = event.target.value;
        console.log('560 checkbox select id :'+selectedId);
    }
    else
    {
        selectedId = event.target.value;
        changedValue = event.target.checked;
        console.log('558 Radio changed changedValue :'+changedValue);
        console.log('Radio Selected Record ID:', selectedId);
    }
    /*
   const  changedValue = event.target.checked;
    console.log('558 changed changedValue :'+changedValue);
    const selectedId = event.target.dataset.recordId;
    console.log('560 select id :'+selectedId);
    */
    if(changedValue == true && this.selectedOption=='Pickup')
    {
        console.log('648 pickup Selected :'+selectedId);
        this.selectedIds.push(selectedId); 
        if(!(this.assignActive))
        {
            this.selectedIds=[];
            this.selectedIds.push(selectedId);
            const selectedItem = this.allPickups.find(item => item.Id === selectedId);
            console.log('566 selectedItem :'+selectedItem.Name);
            console.log('577 selectedItem.FleetXJob__c:'+selectedItem.FleetXJob__c);
            this.jobId=selectedItem.FleetXJob__c;
            this.getJobDetails(this.jobId);
        }
    }   
    if(changedValue != true && this.selectedOption=='Pickup')
    {
        console.log('662 pickup DeSelected :'+selectedId);
        const index = this.selectedIds.indexOf(selectedId);
        this.selectedIds.splice(index, 1);
    }

    if(changedValue ==true && this.selectedOption=='Delivery')
    {
        console.log('669 Delivery Selected :'+selectedId);
        this.selectedSIds.push(selectedId); 
        //this.selectedSIds.push(selectedId);
        /*
        if(!(this.assignActive))
        {
            this.selectedSIds=[];
            this.selectedSIds.push(selectedId);
            const selectedItem = this.allShipments.find(item => item.Id === selectedId);
            console.log('566 selectedItem :'+selectedItem.Name);
            console.log('577 selectedItem.FleetXJob__c:'+selectedItem.FleetXJob__c);
            this.jobId=selectedItem.FleetXJob__c;
            this.getJobDetails(this.jobId);
        }
        */
    }
    if(changedValue !=true && this.selectedOption=='Delivery')
    {
        console.log('684 Delivery DeSelected :'+selectedId);
        const index = this.selectedSIds.indexOf(selectedId);
        this.selectedSIds.splice(index, 1);
    }
    console.log('944');
    if(changedValue ==true && this.selectedOption=='Linehaul')
    {
        this.selectedLHIds.push(selectedId); 
    }
    console.log('949');
    if(changedValue !=true && this.selectedOption=='Linehaul')
    {
        const index = this.selectedLHIds.indexOf(selectedId);
        this.selectedLHIds.splice(index, 1);
    }    
    console.log('955');
    console.log('955 this.selectedIds :'+ this.selectedIds);    
    console.log('955 this.selectedSIds :'+ this.selectedSIds);
    console.log('955 this.selectedSIds Leng :'+ this.selectedSIds.length);    
    console.log('955 this.selectedLHIds :'+ this.selectedLHIds);
    if(this.selectedOption=='Pickup' && selectedId!=null && selectedId!='')
    {
        getPickupsById({
            pickupId:selectedId
        }).then(res=>{
            console.log('719 Res BVC_Origin_Hub__r.Hub_City__c :'+res.BVC_Origin_Hub__r.Hub_City__c);
            this.hubCity=res.BVC_Origin_Hub__r.Hub_City__c;
        }).catch(err=>{
            console.log('721 err :'+err);
        });
    }

}

connectedCallback()
{

    console.log('551 : FleetX_Driver'+this.FleetX_Driver);
    this.options= [
        { label: 'Pickup', value: 'Pickup' }, 
        { label: 'Delivery', value: 'Delivery' },
        { label: 'Linehaul', value: 'Linehaul' },
        { label: 'Airport', value: 'Airport' }
        ];
    this.transportTypeOptions= [{ label: 'Vehicle', value: 'Vehicle' }, { label: 'Walk-in', value: 'Walk-in' }];
    // this.pickupWindow=true;
    this.linehaulWindow=true;
    // this.getPickupRecords();
    this.currentDateTime = new Date().toISOString();
    /*
    this.getShipmentRecords();
    this.getLinehaulRecords(); // Call method to retrieve Linehaul records
    */
    this.cardtitle = this.selectedOption +' Assignment';
    console.log(' 12ABC cardtitle :'+this.cardtitle);
    this.getPickupRecords();
    this.getShipmentRecords();
    this.getLinehaulRecords();  
}

@api getAllRecords()
{
    console.log(' 1014 Job Creation getAllRecords :');
    this.getPickupRecords();
    this.getShipmentRecords();
    this.getLinehaulRecords();  
}
handleChange(event) 
{
        this.selectedOption = event.detail.value;
        this.placeholderText = "Search Vehicles";
        console.log('Selected Option :'+this.selectedOption);
        this.cardtitle = this.selectedOption +' Assignment';
        console.log(' cardtitle :'+this.cardtitle);
       // this.isPickup = this.selectedOption=='Delivery'|| this.selectedOption === 'Linehaul' ? false : true;
       if(this.selectedOption=='Pickup')
       {
           this.selectedSIds=[];
           this.selectedLHIds=[];
           this.shipmentWindow=false;
           this.pickupWindow=true;
           this.AirportlWindow=false;
           this.linehaulWindow=false;
           this.assignedTo=null;
            console.log('619 assignActive :'+this.assignActive) ;
               console.log('622 assignActive :'+this.assignActive) ;
                this.getPickupRecords();
               // this.getShipmentRecords();
               // this.getLinehaulRecords();

       }
       if(this.selectedOption=='Linehaul')
       {
           this.selectedSIds=[];
           this.selectedIds=[];
           this.shipmentWindow=false;
           this.pickupWindow=false;
           this.AirportlWindow=false;
           this.linehaulWindow=true;
           this.assignedTo=null;
           // this.getPickupRecords();
           // this.getShipmentRecords();
            this.getLinehaulRecords();           
       }
       if(this.selectedOption=='Delivery')
       {
        console.log('inside Delivery 1');
        this.selectedIds=[];
        this.selectedLHIds=[];
        this.shipmentWindow=true;
        this.pickupWindow=false;
        this.linehaulWindow=false;
        this.AirportlWindow=false;
        this.assignedTo=null;   
           this.getShipmentRecords();        
       }
       if(this.selectedOption=='Airport')
       {
        console.log('1400 Airport Selected');
           this.selectedSIds=[];
           this.selectedIds=[];
           this.shipmentWindow=false;
           this.pickupWindow=false;          
           this.linehaulWindow=false;
           this.AirportlWindow=true;
           this.assignedTo=null;
       }
}
    queryTerm;

    handleKeyUp(evt) {
        console.log('entered Value :'+evt.target.value);
        const isEnterKey = evt.keyCode === 13;
         console.log('entered Value :'+isEnterKey);
        if (isEnterKey) {
            this.queryTerm = evt.target.value;
        }
    }
    handleKeyUp1(event)
    {

    }
    handleShowToast(title,msg,vari) {
        const event = new ShowToastEvent({
            title: title,
            message: msg,
            variant: vari
        });
        this.dispatchEvent(event);
    } 
showTrip(event)    
{
    console.log('1107 showTrip');
    this.shipmentsSelectionBox(false);
    this.showMainWindow = true;
}
showBulkDelWindow(event)
{
    console.log('1335 showBulkDelWindow');
    const child = this.template.querySelector('c-bulk-delivery-assign');
    if (child) {
      child.parentCall();
    }
    this.showMainWindow = false;
}

showJobWindowOn(event)    
{
console.log(' 1078 Inside showJobWindowOn');
let buttonLabel = event.target.label;
console.log('1440 buttonLabel :'+buttonLabel);
console.log(' this.selectedIds :'+ this.selectedIds);
console.log(' this.selectedSIds :'+ this.selectedSIds);
console.log(' this.selectedLHIds :'+ this.selectedLHIds); 
this.selectedButtonLabel = buttonLabel;
if(buttonLabel!='Airport Route Assign')
{
    
    if(this.selectedIds.length>0 || this.selectedSIds.length>0 || this.selectedLHIds.length > 0)
    {
        this.jobWindow=true;
        this.showSetRoute = true;
    }
    else
    {
         this.handleShowToast('Error','Select Items and Proceed','error');
         this.jobWindow=false;
         this.showSetRoute=false;
    }
}
else
{
    console.log('1458 buttonLabel :'+buttonLabel);
    this.jobWindow=true;
    this.showSetRoute=true;
}

}
// pickup assignment block
assignPickups(event)
{
    console.log('443 selectedIds :'+this.selectedIds);
    console.log('444 selectedIds :'+this.selectedIds);
    console.log('this.assignedTo :'+this.assignedTo);
    for(var x=1;x<this.selectedIds;x++)
    {
        console.log('Value '+x);
    }
   // if((this.selectedIds.length>0 || this.selectedSIds.length>0) && this.assignedTo!='' && (this.assignedTo!=null))
    if(this.selectedIds.length>0 || this.selectedSIds.length>0)
    {
        this.jobWindow=true;
        this.showSetRoute = true;

    }
    else
    {
        if(this.assignedTo==null || this.assignedTo=='')
        {
            this.handleShowToast('Error','Select Value','error');
        }else if(this.selectedSIds || this.selectedIds.length<=0)
        {
            this.handleShowToast('Error','Select Items and Proceed','error');
        }               
    }
} 
// pickup assignment block ends
assignLH(event)
{
    console.log('selectedLHIds :'+this.selectedLHIds);
    console.log('selectedIds :'+this.selectedIds);
    console.log('this.assignedTo :'+this.assignedTo);
    for(var x=1;x<this.selectedIds;x++)
    {
        console.log('Value '+x);
    }
    if(this.selectedLHIds.length>0)
    {
        this.jobWindow=true;
    }
    else
    {
        if(this.assignedTo==null || this.assignedTo=='')
        {
            this.handleShowToast('Error','Select Value ','error');
        }else if(this.selectedSIds || this.selectedIds.length<=0)
        {
            this.handleShowToast('Error','Select Items and Proceed','error');
        }               
    }  
}
// Shipment assignment block
/*
assignShips(event)
{
    console.log('selectedIds :'+this.selectedIds);
    console.log('selectedIds :'+this.selectedIds);
    console.log('this.assignedTo :'+this.assignedTo);
    for(var x=1;x<this.selectedIds;x++)
    {
        console.log('Value '+x);
    }
    if((this.selectedIds.length>0 || this.selectedSIds.length>0) && this.assignedTo!='' && (this.assignedTo!=null))
    {

    }
}
*/
// Shipment assignment block ends
closeModal(event)
{
    this.saveDisable=false;
    this.selectedButtonLabel = null;
    this.AirportlWindow=false;
    this.spin=true;
    this.jobWindow=false;
    this.pickupWindow=false;
    this.shipmentWindow=false;
    this.linehaulWindow=true;
    this.selectedOption='Linehaul';
    this.RouteIdsList.clear();
    this.routeIdList=[];
    this.routeRecords=[];
    this.selectedIds=[];
    this.selectedSIds=[];
    this.selectedLHIds=[];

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
    this.routeRecords=null;  
    this.isLoad=false;
    this.spin=false;   
    this.jobId=null;
    this.isDisabled=false;
    this.Start_KM=null;
    this.End_KM=null;
    this.showPrivateVehicle=false;
    this.privateVehicleNumber=null;
} 
saveJob(event)
{
    console.log('inside saveJob');
    this.jobWindow=false; 
    this.pickupWindow=false;
    this.shipmentWindow=false;
    this.linehaulWindow=true;
    this.selectedOption='Linehaul';

    this.spin=false;
    this.isLoad=false;
} 



handleLookupSelect(event) {
    const selectedItem = event.detail.rec;
    let labelname = event.detail.labelname;
    if(labelname == 'RouteName')
    {
        this.selectedItemName = selectedItem.val;
        var idval = selectedItem.text;
        console.log('PARENT');
        console.log('selectedItemName :'+this.selectedItemName);
        console.log('idval :'+idval);
        this.selectedIdval = idval;
        if(idval!=null)
        {
            getEscorterId({
                recId:idval
            }).then(result=>{
                console.log('1061 res:'+result);
                if(result!=null)
                {
                    this.Escorter=result;  
                    this.showEscorter = true;  
                    console.log('1068 Escorter :'+this.Escorter);
                }
                else
                {
                    this.showEscorter = false; 
                }
            }).catch(error=>{
                console.log('1061 error:'+error);
            });
        }

        this.addRoute();
        
        /*
        if(this.vehicleShowWindow==false)
        {
            this.addRoute();
        } */
    }

    if(labelname == 'createdriver')
    {
        this.FleetX_Driver = selectedItem.text;
    }
    if(labelname == 'createdEscorter')
    {
        this.Escorter = selectedItem.text;
    }
    if(labelname == 'createdFleetX_Gunmen')
    {
        this.FleetX_Gunmen = selectedItem.text;
    }   
    if(labelname == 'createdLoader_1')
    {
        this.Loader_1 = selectedItem.text;
    }      

// second 4 values
    if(labelname == 'createdCustodian2')
    {
        this.Escorter2 = selectedItem.text;
    }  
  
    if(labelname == 'createdDriver2')
    {
        this.Driver_2 = selectedItem.text;
    }   
    if(labelname == 'createdArmedGuard2')
    {
        this.Armed_Guard_2 = selectedItem.text;
    }      
    if(labelname == 'createdLoader2')
    {
        this.Loader_2 = selectedItem.text;
    } 
    
  // =================== FOR EDIT JOB VALUES=======================
  if(labelname == 'editdriver')
    {
        this.edit_FleetX_Driver = selectedItem.text;
        console.log('Edited Driver :'+this.edit_FleetX_Driver);
    }
    if(labelname == 'editEscorter')
    {
        this.edit_Escorter = selectedItem.text;
        console.log('Edited Escorter :'+this.edit_Escorter);
    }
    if(labelname == 'editFleetX_Gunmen')
    {
        this.edit_FleetX_Gunmen = selectedItem.text;
        console.log('Edited edit_FleetX_Gunmen :'+this.edit_FleetX_Gunmen);
    }   
    if(labelname == 'editLoader_1')
    {
        this.edit_Loader_1 = selectedItem.text;
        console.log('Edited edit_Loader_1 :'+this.edit_Loader_1);
    }      

// second 4 values
    if(labelname == 'editCustodian2')
    {
        this.edit_Escorter2 = selectedItem.text;
        console.log('Edited edit_Escorter2 :'+this.edit_Escorter2);
    }  
  
    if(labelname == 'editDriver2')
    {
        this.edit_Driver_2 = selectedItem.text;
        console.log('Edited edit_Driver_2 :'+this.edit_Driver_2);
    }   
    if(labelname == 'editArmedGuard2')
    {
        this.edit_Armed_Guard_2 = selectedItem.text;
        console.log('Edited edit_Armed_Guard_2 :'+this.edit_Armed_Guard_2);
    }      
    if(labelname == 'editLoader2')
    {
        this.edit_Loader_2 = selectedItem.text;
        console.log('1027 Edited edit_Loader_2 :'+this.edit_Loader_2);
    }   
}
@track edit_FleetX_Driver;
@track edit_Escorter;
@track edit_FleetX_Gunmen;     
@track edit_Loader_1;
@track edit_Escorter2;
@track edit_Driver_2;
@track edit_Armed_Guard_2;
@track edit_Loader_2;

@track edit_FleetX_DriverName;
@track edit_EscorterName;
@track edit_FleetX_GunmenName;     
@track edit_Loader_1Name;
@track edit_Escorter2Name;
@track edit_Driver_2Name;
@track edit_Armed_Guard_2Name;
@track edit_Loader_2Name;

getJobDetails(jobId)
{
    getJob({
        fleetxJobId:jobId
    }).then(res=>{
        console.log('1034 Name :'+res.Name);
        console.log('1035 FleetX_Driver__r :'+res.FleetX_Driver__r.Name);

        this.edit_FleetX_DriverName=res.FleetX_Driver__r.Name;
        this.edit_FleetX_Driver = res.FleetX_Driver__c;

        this.edit_EscorterName=res.Escorter__r.Name;
        this.edit_Escorter = res.Escorter__c;

        this.edit_FleetX_GunmenName= res.FleetX_Gunmen__r.Name;
		this.edit_FleetX_Gunmen = res.FleetX_Gunmen__c;

		if(res.Loader_1__c!=null)
            { 
                console.log('1035 Loader_1__c :'+res.Loader_1__r.Name);
                this.edit_Loader_1= res.Loader_1__c; 
                this.edit_Loader_1Name=res.Loader_1__r.Name;
            }        
		if(res.Escorter2__c !=null)
            { 
                console.log('1035 Escorter2__c :'+res.Escorter2__r.Name);
                this.edit_Escorter2= res.Escorter2__c; 
                this.edit_Escorter2Name=res.Escorter2__r.Name;
            }		
		if(res.Driver_2__c !=null)
            { 
                console.log('1035 Driver_2__c :'+res.Driver_2__r.Name);
                this.edit_Driver_2= res.Driver_2__c; 
                this.edit_Driver_2Name=res.Driver_2__r.Name;
            }		
		if(res.Armed_Guard_2__c !=null)
            { 
                console.log('1035 edit_Armed_Guard_2Name :'+res.Armed_Guard_2__r.Name);
                this.edit_Armed_Guard_2= res.Armed_Guard_2__c; 
                this.edit_Armed_Guard_2Name=res.Armed_Guard_2__r.Name;
            }         		
		if(res.Loader_2__c !=null)
            { 
            console.log('1035 Loader_2__c :'+res.Loader_2__r.Name);
            this.edit_Loader_2= res.Loader_2__c; 
            this.edit_Loader_2Name=res.Loader_2__r.Name;
            }        
    }).catch(err=>{

    });
}
handleEmpty(event)
{
    console.log('<======= 1086 ===========>');
    let res = event.detail.val;
    let searchtext = event.detail.searchtext;
    console.log('<======= 1086 res :'+res);
    console.log('<======= 1086 searchtext :'+searchtext);
    if(res=='null' && this.assignActive==false)
    {
        if(searchtext == 'Driver')
        {
                this.edit_FleetX_Driver=null;
        }
        if(searchtext == 'Escorter')
        {
                this.edit_Escorter=null;
        } 
        if(searchtext == 'Gunmen')
        {
                this.edit_FleetX_Gunmen=null;
        }        
    }
}
editUpdate(event)
{
    this.spin=true;
    console.log('Edited Driver :'+this.edit_FleetX_Driver);
    console.log('Edited Escorter :'+this.edit_Escorter);
    console.log('Edited edit_FleetX_Gunmen :'+this.edit_FleetX_Gunmen);
    console.log('Edited edit_Loader_1 :'+this.edit_Loader_1);
    console.log('Edited edit_Escorter2 :'+this.edit_Escorter2);
    console.log('Edited edit_Driver_2 :'+this.edit_Driver_2);
    console.log('Edited edit_Armed_Guard_2 :'+this.edit_Armed_Guard_2);
    console.log('Edited edit_Loader_2 :'+this.edit_Loader_2);  
    if(this.edit_FleetX_Driver!=null && this.edit_Escorter!=null && this.edit_FleetX_Gunmen!=null)
    {
        console.log('SATISFIED');
        saveEditedJob({
            edit_FleetX_Driver:this.edit_FleetX_Driver,
            edit_Escorter:this.edit_Escorter,
            edit_FleetX_Gunmen: this.edit_FleetX_Gunmen,     
            edit_Loader_1: this.edit_Loader_1,
            edit_Escorter2:this.edit_Escorter2,
            edit_Driver_2:this.edit_Driver_2,
            edit_Armed_Guard_2:this.edit_Armed_Guard_2,
            edit_Loader_2:this.edit_Loader_2,
            jobId:this.jobId
        }).then(res=>{
            this.spin=false;
            this.handleShowToast('success',' Job Updated Successfully','success');
            this.cloaseEditJob();
        }).catch(err=>{
            this.spin=false;
            this.handleShowToast('error',' Job Updation Error :'+err,'error');
        });
        
    }
    else
    {
        this.spin=false;
        this.handleShowToast('error',' Fill All Amndatory Fields','error');
    }
}
cloaseEditJob()
{
    this.edit_FleetX_DriverName=null;
    this.edit_EscorterName=null;
    this.edit_FleetX_GunmenName=null;     
    this.edit_Loader_1Name=null;
    this.edit_Escorter2Name=null;
    this.edit_Driver_2Name=null;
    this.edit_Armed_Guard_2Name=null;
    this.edit_Loader_2Name=null;

    this.edit_FleetX_Driver=null;
    this.edit_Escorter=null;
    this.edit_FleetX_Gunmen=null;     
    this.edit_Loader_1=null;
    this.edit_Escorter2=null;
    this.edit_Driver_2=null;
    this.edit_Armed_Guard_2=null;
    this.edit_Loader_2=null;
this.closeModal();    
}
handleSuccess(recId)
//handleSuccess(event)
{
    console.log('1517 handleSuccess');
    this.spin=true;
        //const recordId = event.detail.id;
    const recordId=recId;
    console.log('1521 New record ID:', recordId);
    console.log('1522 selectedIds pickupIds :'+this.selectedIds);
    console.log('1523 selectedSIds Shipment Ids :'+this.selectedSIds);
    console.log('1524 selectedLHIds LineHaulIds :'+this.selectedLHIds);
    console.log('1525 this.assignedTo :'+this.assignedTo);
    console.log('1526 this.allIds :'+this.allIds);

    if(this.selectedIds.length>0 || this.selectedSIds.length>0 || this.selectedLHIds.length>0)
    {
        this.jobWindow=false;
        updateRecords({
            pickupIds:this.selectedIds,
            userId : this.assignedTo,
            shipIds:this.selectedSIds,
            LHIds : this.selectedLHIds,
            fleetxJobId : recordId,
            routeIds: this.allIds
        }).then(result=>{
            if(result==true)
            {
               // window.alert('Job Created Successfully');
                console.log('1542 success');
                // this.handleShowToast('Success',this.selectedOption+' Assigned Successfully','success');
                this.allShipments=null;
                this.allPickups=null;
                this.assignedTo=null;
                this.customer=null;
                this.selectedLHIds=[];
                this.selectedIds = [];
                this.selectedSIds=[];
                this.getPickupRecords();
                this.getShipmentRecords(); 
                this.getLinehaulRecords();               
                this.selectedUser='';
                this.selectedAc='';  
                this.spin=false;
                this.showPrivateVehicle=false;
                this.privateVehicleNumber='';
               // this.jobWindow=false;              
            }
            else
            {
                this.handleShowToast('Error','Failed to Assign '+this.selectedOption,'error');
                console.log('failed result');
            }
        }).catch(error=>{
                this.handleShowToast('Error','updation Failed','error');
                console.log('fail update');
        });
        this.RouteIdsList.clear();
        this.routeIdList=[];
        this.clearFields();        
    } 
// added newly
    console.log('1575 success');
   // this.handleShowToast('Success',this.selectedOption+' Assigned Successfully','success');
    this.allShipments=null;
    this.allPickups=null;
    this.assignedTo=null;
    this.customer=null;
    this.selectedLHIds=[];
    this.selectedIds = [];
    this.selectedSIds=[];
    this.getPickupRecords();
    this.getShipmentRecords(); 
    this.getLinehaulRecords();               
    this.selectedUser='';
    this.selectedAc='';  
    this.spin=false;
    this.showPrivateVehicle=false;
    this.privateVehicleNumber='';
    
    this.RouteIdsList.clear();
    this.routeIdList=[];
    this.clearFields();
// upto here
    this.RouteIdsList.clear();
    this.routeIdList=[];
    this.routeRecords=[];
    this.spin=false;
    this.isLoad=false;
    this.getAllRecords();
} 


}