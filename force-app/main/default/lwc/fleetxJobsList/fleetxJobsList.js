import { LightningElement,api,track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
import getJobsList from '@salesforce/apex/FleetxJobsListHelper.getJobsList';
import getPickupsByJob from '@salesforce/apex/FleetxJobsListHelper.getPickupsByJob';

import getShipmentsByJob from '@salesforce/apex/FleetxJobsListHelper.getShipmentsByJob';
import getLHByJob from '@salesforce/apex/FleetxJobsListHelper.getLHByJob';

import removeJobFromPickup from '@salesforce/apex/FleetxJobsListHelper.removeJobFromPickup';
import CloseWalkingFXJob from '@salesforce/apex/FleetxJobsListHelper.CloseWalkingFXJob';
import removeJobFromLH from '@salesforce/apex/FleetxJobsListHelper.removeJobFromLH';
import removeJobFromShipment from '@salesforce/apex/FleetxJobsListHelper.removeJobFromShipment';

import mapJobToPickup from '@salesforce/apex/FleetxJobsListHelper.mapJobToPickup';

import mapJobToShipment from '@salesforce/apex/FleetxJobsListHelper.mapJobToShipment';
import mapJobToLH from '@salesforce/apex/FleetxJobsListHelper.mapJobToLH';

import updateFXJob from '@salesforce/apex/FleetxJobsListHelper.updateFXJob';

import savePhoto from "@salesforce/apex/FleetxJobsListHelper.savePhoto";


export default class FleetxJobsList extends NavigationMixin(LightningElement) 
{
    @track jobsList;
    @track editJob=false;
    @track showEditRecord=false
    @track jobRecordId;
    @track jobIdForPickups;
    @track pickupsList;
    @track ShipList;
    @track LHList;
    @track managePickupsScreen=false;
    @track addPickupId;
    @track addShId;
    @track addLHId;
    @track showAdd=true;
    @track showAdd1=true;
    @track showAdd2=true;
    @track addedPickupIds;
    @track newJob=false;

    @track DriverId;
    @track EscorterId;   
    @track DrId;
    @track EsId; 

    @track Driver1Id;
    @track Escorter1Id;
    @track DrId1;
    @track EsId1;   


    @track showendKm=false;
    @track EndKM;

    @track childFlag=true;

    @track Searchedroute;
    @track RouteOptions=[];
    @track AllJobsList;
    @track showFileWindow = false;
    @track filteredRecords = [];

closeWindow()
{
    this.showFileWindow=false;
}
// added starts here
get acceptedFormats() {
        return ['.png','.jpg','.jpeg'];
    }
uploadJobPhoto(event) {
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
        if (!resizedImage) {
            this.showToast('Error', 'Please select an image.', 'error');
            return;
        }
        await savePhoto({ 
                fileData: resizedImage,
                LinkedrecordId : jobName,
                FileName :'Fleetx Job Photo'
            }).then((result) => {
                this.isLoad = false;
                if(result){
                    this.showToast('Success', 'Fleetx Job Photo Uploaded Successfully', 'success');
                }else{
                    this.showToast('Error', 'Fleetx Job Photo Not Uploaded', 'error');
                }
            }).catch((error) => {
                this.showToast('Alert', 'Error in uploading Fleetx Job Photo', 'warning');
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
handleRouteChange(event)
{
    let routeName = event.target.value;
    console.log('57 routeName :'+routeName);
    let searchList=[];
    if(routeName=='Select')
    {
        this.jobsList = this.AllJobsList;
    }
    else
    {
        for(let i=0;i<this.AllJobsList.length;i++)
        {
            if(this.AllJobsList[i].FleetX_RouteName__r.Name == routeName)
            {
                searchList.push(this.AllJobsList[i]);
            }
        }
        console.log('route Jobs :'+JSON.stringify(searchList));
        this.jobsList = searchList;
    }


}
handleClose(event)
{
    // this.showendKm=true; // commented on 26-05-2025\
    console.log('180 handle Edit');
    const recId = event.currentTarget.dataset.recordId;
    console.log('182 recId :'+recId);
    this.jobRecordId=recId;
    let editedJOb = this.jobsList.find((record) => record.Id === this.jobRecordId);
    console.log('185 editedJOb :'+JSON.stringify(editedJOb));
    this.showendKm = editedJOb.Transport_Type__c=='Vehicle'?true:false; // added on 26-05-2025
    if(!this.showendKm)
    {
        CloseWalkingFXJob({
            jobId : editedJOb.Id
        }).then(res=>{
            if(res=='success')
            {
                this.getTodayJobRecords();
                this.showToast('Success!!', 'Job '+editedJOb.Name+' Closed Successfully', 'success', 'dismissable');
            }
            else
            {
                this.showToast('Error!!', res, 'error', 'dismissable');
            }
        }).catch(error=>{
            this.showToast('Error!!', error, 'error', 'dismissable');
        });
    }
    else
    {
        this.editJob=true;
    }

}
changeEndKM(event)
{
    let endKM = event.target.value;
    console.log('38 endKM :'+endKM);
    this.EndKM = endKM;
}
openHome(event)
{
    this.newJob=false;
}

 connectedCallback() 
 {
    this.newJob=false;
    this.getTodayJobRecords();
 }
CreatenewJob(event)
{
    console.log('AAAAAA');
    this.newJob=true;
}
afterSave(event)
{
    console.log('77 After Save');
     this.getTodayJobRecords();
     this.newJob=false;
     /*
    const childComp = this.template.querySelector('c-job-creation');
    if (childComp) {
        console.log('82 calling getAllRecords');
        childComp.getAllRecords(); 
    }  */

}
getTodayJobRecords()
{
    getJobsList().then(result=>{
    console.log('Got Jobs Result : '+JSON.stringify(result));
    this.jobsList = result!=null?result:null;
    this.AllJobsList = result!=null?result:null;
    if(this.jobsList.length>0)
    {
        this.RouteOptions.push({ label:'Select', value: 'Select'});
        for(let i=0;i<this.jobsList.length;i++)
        {
            console.log('226 this.jobsList[i].Name:'+this.jobsList[i].Name);
            console.log('226 this.jobsList[i].FleetX_RouteName__c:'+this.jobsList[i].FleetX_RouteName__c);
            if(this.jobsList[i].FleetX_RouteName__c!=null && this.jobsList[i].FleetX_RouteName__c!='')
            {
                if(!this.RouteOptions.find(option => option.value === this.jobsList[i].FleetX_RouteName__r.Name))
                {
                    this.RouteOptions.push({ label:this.jobsList[i].FleetX_RouteName__r.Name, value: this.jobsList[i].FleetX_RouteName__r.Name});
                }
            }    
        }        
    }
    console.log('109 this.RouteOptions: '+JSON.stringify(this.RouteOptions));

        }).catch(error=> {
        console.log('got Error while getting Jobs ');
        });
}

 handleJobEdit(event)
 {
    console.log('267 handle Edit');
    const recId = event.currentTarget.dataset.recordId;
    console.log('269 recId :'+recId);
    this.jobRecordId=recId;
    this.editJob=true;
    this.showEditRecord = true;
    let editedJOb = this.jobsList.find((record) => record.Id === this.jobRecordId);
    console.log('274 editedJOb :'+JSON.stringify(editedJOb));
    

    if(editedJOb.FleetX_Driver__c!=null && editedJOb.FleetX_Driver__c!='')
    {
        this.DriverId=editedJOb.FleetX_Driver__r.Name;
        this.DrId = editedJOb.FleetX_Driver__c;
    }
     if(editedJOb.Escorter__c!=null && editedJOb.Escorter__c!='')
    {
        this.EscorterId=editedJOb.Escorter__r.Name;
        this.EsId = editedJOb.Escorter__c;
    } 

    if(editedJOb.End_KM__c!=null && editedJOb.End_KM__c!='')
    {
        this.EndKM = editedJOb.End_KM__c;
    } 

    if(editedJOb.Driver_2__c!=null && editedJOb.Driver_2__c!='')
    {
        this.Driver1Id=editedJOb.Driver_2__r.Name;
        this.DrId1 = editedJOb.Driver_2__c;
    }
     if(editedJOb.Escorter2__c!=null && editedJOb.Escorter2__c!='')
    {
        this.Escorter1Id=editedJOb.Escorter2__r.Name;
        this.EsId1 = editedJOb.Escorter2__c;
    }             
 }
getPickups()
{
    getPickupsByJob({
        jobId:this.jobIdForPickups
    }).then(result=>{
        console.log('108 Got Pickups Result : '+JSON.stringify(result));
        this.pickupsList = result;
    }).catch(error=>{
        console.log('111 got Error while getting Pickusp ');
    });
}

getShipments()
{
    getShipmentsByJob({
        jobId:this.jobIdForPickups
    }).then(result=>{
        console.log('120 Got Shipments Result : '+JSON.stringify(result));
        this.ShipList = result;
    }).catch(error=>{
        console.log('123 got Error while getting Pickusp ');
    });
}

getLineHauls()
{
    getLHByJob({
        jobId:this.jobIdForPickups
    }).then(result=>{
        console.log('132Got LH Result : '+JSON.stringify(result));
        this.LHList = result;
    }).catch(error=>{
        console.log('135 got Error while getting Pickusp ');
    });
}

 getAllLists(event)
 {
    console.log('handlePickups');
    const recId = event.currentTarget.dataset.recordId;
    console.log('29 recId :'+recId); 
    this.jobIdForPickups = recId;
    this.getPickups();
    this.getLineHauls();
    this.getShipments();
    this.managePickupsScreen=true;  

 }
  haandleDeleteLH(event)
 {
      console.log('haandleDeleteLH');
    const recId = event.currentTarget.dataset.recordId;
    console.log('Delete LH recId :'+recId); 
    removeJobFromLH({
        lhId:recId
    }).then(result=>{
        console.log('Removed LineHaul ');
        this.getLineHauls();
        this.showToast('Success!!', result, 'success', 'dismissable');
    }).catch(error=>{
    console.log('got Error while Removing LineHaul ');
    });   
 }
 haandleDeleteSH(event)
 {
      console.log('haandleDeleteSH');
    const recId = event.currentTarget.dataset.recordId;
    console.log('Delete Shipment recId :'+recId); 
    removeJobFromShipment({
        shipId:recId
    }).then(result=>{
        console.log('Removed Shipment ');
        this.getShipments();
        this.showToast('Success!!', result, 'success', 'dismissable');
    }).catch(error=>{
    console.log('got Error while Removing Shipment ');
    });   
 }
 haandleDeletePickup(event)
 {
    console.log('haandleDeletePickup');
    const recId = event.currentTarget.dataset.recordId;
    console.log('Delete Pickup recId :'+recId); 
    removeJobFromPickup({
        pickupId:recId
    }).then(result=>{
        console.log('Removed Pickup ');
        this.getPickups();
        this.showToast('Success!!', result, 'success', 'dismissable');
    }).catch(error=>{
    console.log('got Error while Removing Pickusp ');
    }); 
 }

 haandleAddPickup(event)
 {
    // this.showToast('Success!!', 'Under Implementation', 'success', 'dismissable');
    if(this.jobIdForPickups!=null && this.addPickupId!=null)
    {
        
       mapJobToPickup({
        jobId:this.jobIdForPickups,
        pickupId:this.addPickupId
       }).then(result=>{
        console.log('Substring found! 123 :'+result);        
        if (result.includes('Update failed')) 
        {
        console.log('Substring found!');
        this.showToast('Error!!', result, 'error', 'dismissable');
        }
        else
        {
            console.log('1122');
            const child = this.template.querySelector('c-custom-lookup-sb');
            console.log('3333');
            if(child){ child.clearValue(); }
            
            this.getPickups();
            this.showToast('Success!!', result, 'success', 'dismissable');
        }    
       }).catch(error=>{
       });
       
    }
    else
    {

    }
 }
 // adding new Shipment
haandleAddSH(event)
 {
    console.log('Substring found! 123 :'); 
    if(this.jobIdForPickups!=null && this.addShId!=null)
    {
        
       mapJobToShipment({
        jobId:this.jobIdForPickups,
        shipId:this.addShId
       }).then(result=>{
        console.log('Substring found! 123 :'+result);        
        if (result.includes('Update failed')) 
        {
        console.log('Substring found!');
        this.showToast('Error!!', result, 'error', 'dismissable');
        }
        else
        {
            console.log('1122');
            this.childFlag=false;
            const child1 = this.template.querySelector('c-custom-lookup-sb');
            console.log('3333');
            if(child1){ child1.clearValue1(); }
            
            this.getShipments();
            this.showToast('Success!!', result, 'success', 'dismissable');
        }    
       }).catch(error=>{
       });
       
    }
    else
    {

    }
 }
// adding new LineHaul
haandleAddLH(event)
 {
    console.log('281 haandleAddLH Substring found! 123 :'); 
    if(this.jobIdForPickups!=null && this.addLHId!=null)
    {
        
       mapJobToLH({
        jobId:this.jobIdForPickups,
        lhId:this.addLHId
       }).then(result=>{
        console.log('Substring found! 123 :'+result);        
        if (result.includes('Update failed')) 
        {
        console.log('Substring found!');
        this.showToast('Error!!', result, 'error', 'dismissable');
        }
        else
        {
            console.log('1122');
            const child2 = this.template.querySelector('c-custom-lookup-sb');
            console.log('3333');
            if(child2){ child2.clearValue2(); }
            
            this.getLineHauls();
            this.showToast('Success!!', result, 'success', 'dismissable');
        }    
       }).catch(error=>{
       });
       
    }
    else
    {

    }
 }
 closeJobEditModal(event)
 {
    console.log('37 A closeModal');
    this.editJob=false;
    this.showendKm=false;
    this.EndKM=null;
 }
closePickupManageModal(event)
 {
    console.log('37 B closeModal');
    this.managePickupsScreen=false; 
    this.jobIdForPickups=null;
 }

handleLookupSelect(event) {
    const selectedItem = event.detail.rec;
    let labelname = event.detail.labelname;
    console.log('148 selectedItemName :'+JSON.stringify(selectedItem));
    console.log('147selectedItemName :'+selectedItem.val);
    console.log('148 selectedItemName :'+labelname);
    if(labelname == 'createdriver')
    {
        this.DriverId = selectedItem.val;
        this.DrId = selectedItem.text;
    }
    if(labelname == 'createdEscorter')
    {
        this.EscorterId = selectedItem.val;
        this.EsId = selectedItem.text;
    }

    switch(labelname)
    {
        case 'createdriver1': 
                            this.Driver1Id = selectedItem.val;
                            this.DrId1 = selectedItem.text;
                            break;
        case 'createdEscorter1':
                            this.Escorter1Id = selectedItem.val;
                            this.EsId1 = selectedItem.text;
                            break;
    }
    console.log('');
}


 UpdateJob(event)
 {
    console.log('364 UpdateJob');
    console.log('365 jobRecordId:'+this.jobRecordId);
    console.log('366 EndKM :'+this.EndKM);
    console.log('366 showendKm :'+this.showendKm);
    let editedJOb = this.jobsList.find((record) => record.Id === this.jobRecordId);
    console.log('165 editedJOb :'+JSON.stringify(editedJOb));

    console.log('176 this.DriverId :'+this.DriverId);
    console.log('165 EscorterId :'+this.EscorterId);
    console.log('176 this.Driver1Id :'+this.Driver1Id);
    console.log('165 Escorter1Id :'+this.Escorter1Id);

    if((this.DrId!=null && this.DrId!='' && this.EsId!=null && this.EsId!='' && this.showendKm==false)||(this.EndKM!=null && this.EndKM!='' && this.showendKm==true))
    {
        this.editJob=false;
        updateFXJob({
            jobId:this.jobRecordId,
            DrId:this.DrId,
            EsId:this.EsId,
            DrId1:this.DrId1,
            EsId1:this.EsId1,
            endKM :this.EndKM,
            showendKm : this.showendKm
        }).then(res=>{
            if(res=='success')
            {                
                this.getTodayJobRecords();
                this.showToast('Success!!', 'Job Updated successfully!!', 'success', 'dismissable');
               
                this.showendKm=false;
                this.EndKM=null;
                this.showFileWindow=true;
            }
            else
            {
                
                console.log('477------: '+JSON.stringify(res)) ;
                const errorList = JSON.stringify(res).split(';');
                if(errorList.length>1)
                {
                    const subError = errorList[1].split(':');
                    let showMsg = subError.length>1?subError[1]:subError;
                    this.showToast('Error!!', showMsg, 'error', 'dismissable');
                }
                else
                {
                    this.showToast('Error!!', res, 'error', 'dismissable');
                }
                this.EndKM='';
            }
        }).catch(err=>{
               console.log('479------') ;
        })
    }
    else
    {
        if(this.showendKm==true)
        {
            this.showToast('Error!!', 'Enter End Km and Continue', 'error', 'dismissable');
        }
        else
        {
            this.showToast('Error!!', 'Fill Values and Save', 'error', 'dismissable');
        }
        
    }
    
    this.showEditRecord=false;
    /*
   this.editJob=false;
   this.getTodayJobRecords();
   this.showToast('Success!!', 'Record Updated successfully!!', 'success', 'dismissable');
   */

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
handlepickupSelect(event)
{
    let pickupId = event.detail;
        console.log('374 pickupId:'+pickupId.rec.val);
        console.log('375 pickupId:'+pickupId.rec.text);
        this.addPickupId = pickupId.rec.text;
        this.showAdd=this.addPickupId!=null?false:true;
}
handleShipSelect(event)
{
    let pickupId = event.detail;
        console.log('382 SH:'+pickupId.rec.val);
        console.log('383 SH:'+pickupId.rec.text);
        this.addShId = pickupId.rec.text;
        this.showAdd1=this.addShId!=null?false:true;
}
handleLHSelect(event)
{
    let pickupId = event.detail;
        console.log('390 addLHId:'+pickupId.rec.val);
        console.log('391 addLHId:'+pickupId.rec.text);
        this.addLHId = pickupId.rec.text;
        this.showAdd2=this.addLHId!=null?false:true;
}
}