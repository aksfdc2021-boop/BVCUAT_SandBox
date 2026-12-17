import { LightningElement, api, track,wire } from 'lwc';
import getVehicles from '@salesforce/apex/VehicleDashBoardHelper.getVehicles';
import updateVehicle from '@salesforce/apex/VehicleDashBoardHelper.updateVehicle';
import VEHICLE_OBJECT from '@salesforce/schema/Transport__c';
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import { getObjectInfo } from 'lightning/uiObjectInfoApi';

export default class VehicleDashBoard extends LightningElement {
    @track recordTypeId;
    @track vechiclesData;
    @track vehicleNumber;
    @track showModal = false;
    @track reportingTime;
    @track ScheduledTime;
    @track Gunmen;
    @track driver;
    @track vendorName;
    @track addNewVehicle = false;
    @track showDashboard = true;

    @track newVehicleId;
    @track detailsScreen=false;
    @track fileScreen=false;

    @track VehicleRC=false;
    @track DriverLicense=false;
    @track GunmanID=false;
    @track modalTitle='Add New Vehicle Details';
    @track showRemarks=false;

    @track vehicleIdSelected;
    @track vehSelectedId;    
    @track startScreen=true;
    checkboxValue = true;

    @track Gunmen;
    @track BranchName;
    @track Driver;
    @track VendorDriver1;
    @track VendorDriverEmpCode1;
    @track VendorGunMen1;
    @track VendorGunmentEmpCode1;
   // @track ScheduledTime;
   // @track ReportingTime;
    @track VendorDriver2;
    @track VendorDriverEmpCode2;
    @track VendorGunMen2;
    @track VendorGunmentEmpCode2;
    @track todayDate;
    @track ShedtimeValue=null;
    @track ReptimeValue=null;

    @wire(getObjectInfo, { objectApiName: VEHICLE_OBJECT })
    objectInfoHandler({ data, error }) {
    if (data) {
        // Get the record type ID by name (e.g., "Support")
        const rtis = data.recordTypeInfos;
        this.recordTypeId = Object.values(rtis).find(rti => rti.name === 'Vendor Vehicle').recordTypeId;
    } else if (error) {
        console.error(error);
    }
}


    connectedCallback() {
    const today = new Date();
    this.todayDate = today.toISOString().split('T')[0]; // 'YYYY-MM-DD'
    this.vehicleData(false);
    }

    openPartnerVehicle(event) {
        console.log('24 openPartnerVehicle');
        this.showDashboard = false;
        let val = event.target.dataset.id;
        let fieldName = event.target.label;
        console.log('29 fieldName :'+fieldName);
        if(fieldName=='End Vehicle')
        {
            console.log('32 val :'+val);
            this.vehSelectedId = val;
            console.log('33 fieldName :'+fieldName);
            const selectedRecord = this.vechiclesData.find(record => record.Id === val);
            this.vehicleIdSelected= selectedRecord.Name;
            this.startScreen=false;
        }
        else
        {
            this.startScreen=true;
            this.vehicleIdSelected = null;
        }
    }

    movetoDashboard(event) {
        this.showDashboard = true;
    }

    addNew(event) {
        this.addNewVehicle = true;
        this.detailsScreen = true;
    }

    afterClick(event) 
    {
        console.log('afterClick');
        console.log('this.GunmanID : '+this.GunmanID);
        console.log('this.DriverLicense : '+this.DriverLicense);
        console.log('this.VehicleRC : '+this.VehicleRC);
        
        this.detailsScreen = false;
        this.fileScreen=false;
        this.addNewVehicle = false;
        /*
        if(this.GunmanID==true && this.DriverLicense==true && this.VehicleRC==true)
        {
            this.detailsScreen = false;
            this.fileScreen=false;
            this.addNewVehicle = false;
            this.modalTitle='Add New Vehicle Details';
        }            
        else
        {
            this.showNotification('error', 'Please upload All Files', 'error');
        } */
    }

changeVehicleType(event)
{
    let vehicletype = event.detail.value;
    console.log('86 vehicletype :'+vehicletype);
    this.showRemarks = (vehicletype=='Temporary')?true:false;
}

handleUploadFinished(event) {
        // Get uploaded files info
        const uploadedFiles = event.detail.files;
        const uploadSource = event.target.name;
        let uploadedFileNames = uploadedFiles.map(file => file.name).join(', ');
        switch(uploadSource)
        {
            case 'VehicleRC': this.VehicleRC=true; break;
            case 'DriverLicense': this.DriverLicense = true; break;
            case 'GunmanID': this.GunmanID=true; break;                        
        }
        if(this.GunmanID==true && this.DriverLicense==true && this.VehicleRC==true)
        {
            this.detailsScreen = false;
            this.fileScreen=false;
            this.addNewVehicle=false;
            this.modalTitle='Add New Vehicle Details';
        }
        this.showNotification('success', uploadSource+'File Uploaded Successfully', 'success');

    }

    handleSuccess(event) {
        let vehId = event.detail.id;
        console.log('Vehicle Created: ' + vehId);
        this.newVehicleId = vehId;
        this.showNotification('success', 'Vehicle Created Successfully', 'success');
       // this.addNewVehicle = false;
       this.detailsScreen = false;
       this.modalTitle='Add New Vehicle Documents';
        this.fileScreen=true;
        this.vehicleData(false);
    }

    allVehicles(event) {
        this.vehicleData(false);
    }

    startedVehicles(event) {
        this.vehicleData(true);
    }

    vehicleData(startedVehicles) {
        getVehicles({ startedVehicles: startedVehicles })
            .then(res => {
                console.log('141 Fetched Vehicles:',JSON.stringify(res));
                if (res) {
                    this.vechiclesData = res.map(vehicle => ({
                        ...vehicle,
                        showEnd: vehicle.Vehicle_Status__c === 'Started',
                        formattedScheduleTime: this.formatDateTimeIndian(vehicle.Schedule_Time__c),
                        formattedReportingTime: this.formatDateTimeIndian(vehicle.Reporting_Time__c)
                    }));
                } else {
                    console.log('No data received');
                }
            })
            .catch(err => {
                console.log('Error fetching vehicles:', err);
            });
    }

    changeValues(event) {
        let Vehicle = event.detail;
        console.log('Selected Vehicle ID:', Vehicle.rec.val);
        console.log('Selected Vehicle Name:', Vehicle.rec.text);

        this.vehicleNumber = Vehicle.rec.text;
        console.log('Vehicle Number:', this.vehicleNumber);

        if (this.vehicleNumber) {
            for (let vehicle of this.vechiclesData) {
                if (vehicle.Id === this.vehicleNumber && vehicle.Reporting_Time__c) {
                    this.reportingTime = this.formatDateTimeIndian(vehicle.Reporting_Time__c);
                }
            }
            this.showModal = true;
        }
    }

changeVehicleValue(event)
{
    const changedValue = event.target.value;
    console.log('changedValue:', changedValue);
    const fieldName = event.target.fieldName;
    console.log('fieldName:'+fieldName);
    switch(fieldName)
    {
        case 'FleetX_People__c':this.Gunmen = changedValue;break;
        case 'Current_BVC_Hub__c':this.BranchName = changedValue;break;
        case 'Driver__c':this.Driver = changedValue;break;
        case 'Outside_Driver__c':this.VendorDriver1 = changedValue;break;
        case 'Vendor_Driver_EMP_Code1__c':this.VendorDriverEmpCode1 = changedValue;break;
        case 'Outside_Gunmen__c':this.VendorGunMen1 = changedValue;break;
        case 'Vendor_Gunmen_EMP_Code1__c':this.VendorGunmentEmpCode1 = changedValue;break;
       // case '':this.ScheduledTime = changedValue;break;
       // case '':this.ReportingTime = changedValue;break;
        case 'Vendor_Driver1__c':this.VendorDriver2 = changedValue;break;        
        case 'Vendor_Driver_EMP_Code2__c':this.VendorDriverEmpCode2 = changedValue;break;
        case 'Vendor_Gunmen1__c':this.VendorGunMen2 = changedValue;break;
        case 'Vendor_Gunmen_EMP_Code2__c':this.VendorGunmentEmpCode2 = changedValue;break; 
    }
}
    handleShedTimeChange(event) { console.log('70 handleRepTimeChange');
        this.ShedtimeValue = event.target.value;
        console.log('Selected ShedtimeValue:', this.ShedtimeValue);
    }

    handleRepTimeChange(event) {
        console.log('75 handleRepTimeChange');
    this.ReptimeValue = event.target.value;
    console.log('Selected ReptimeValue:', this.ReptimeValue);
    }
    saveVehicle(event) {
        console.log('Saving Vehicle');
        let saveFlag=true;
        if(this.ShedtimeValue==null || this.ReptimeValue==null)
        {
            saveFlag=false;
        }
        if(saveFlag)
        {
            updateVehicle(
                { 
                    vehId: this.vehicleNumber,
                    DriverId : this.Driver,
                    RepTime : this.ReptimeValue,
                    ShedtimeValue : this.ShedtimeValue,
                    Gunmen: this.Gunmen,
                    BranchName: this.BranchName,
                    VendorDriver1:this.VendorDriver1,
                    VendorDriverEmpCode1 : this.VendorDriverEmpCode1,
                    VendorGunMen1 : this.VendorGunMen1,
                    VendorGunmentEmpCode1 : this.VendorGunmentEmpCode1,
                    VendorDriver2 : this.VendorDriver2,
                    VendorDriverEmpCode2 : this.VendorDriverEmpCode2,
                    VendorGunMen2: this.VendorGunMen2,
                    VendorGunmentEmpCode2 : this.VendorGunmentEmpCode2
                }).then(rest=>{
                    console.log('272 Res :'+rest);
                    if(rest=='success')
                    {
                        this.showModal = false;
                        this.showNotification('success', 'Vehicle Updated Successfully', 'success');
                        this.vehicleData(true);
                        this.closeVehicle();
                        this.clearValues();
                    }
                    else
                    {
                        this.showNotification('error', rest, 'error');
                    }

                }).catch(error=>{
                    this.showNotification('error', error, 'error');
                })
        }
        else
        {
            console.log('Saving Error Madatory fields');
            this.showNotification('error', 'Fill Madatory Fields and Save', 'error');
        }
    }
clearValues()
{
    this.Driver=null;
    this.ReptimeValue=null;
    this.ShedtimeValue=null;
    this.Gunmen=null;
    this.BranchName=null;
    this.VendorDriver1=null;
    this.VendorDriverEmpCode1=null;
    this.VendorGunMen1=null;
    this.VendorGunmentEmpCode1=null;
    this.VendorDriver2=null;
    this.VendorDriverEmpCode2=null;
    this.VendorGunMen2=null;
    this.VendorGunmentEmpCode2 =null; 
}
    closeVehicle(event) {
        console.log('Closing Vehicle Modal');
        this.showModal = false;
        this.vendorName = null;
        this.driver = null;
        this.reportingTime = null;
    }

    changeValue(event) {
        let FieldLabel = event.target.name;
        console.log('Changed Field:', FieldLabel);
        const changedValue = event.target.value;
        console.log('New Value:', changedValue);

        switch (FieldLabel) {
            case 'VendorName': this.vendorName = changedValue; break;
            case 'Driver': this.driver = changedValue; break;
            case 'reportingTime': this.reportingTime = changedValue; break;
            case 'ScheduledTime': this.ScheduledTime = changedValue; break;
        }
    }

    showNotification(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant,
        });
        this.dispatchEvent(evt);
    }

    // Utility function to format date-time in Indian format (DD/MM/YYYY HH:mm)
    formatDateTimeIndian(dateTimeString) {
        if (!dateTimeString) return '';
        const date = new Date(dateTimeString);
        return date.toLocaleString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    }
}