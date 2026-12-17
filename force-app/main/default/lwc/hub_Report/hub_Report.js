import { LightningElement,api,track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import getPickups from '@salesforce/apex/ReportHelper.getPickups';
import getPickups1 from '@salesforce/apex/ReportHelper.getPickups1';
//import assignPickups from '@salesforce/apex/jobCreationHelper.assignPickups';
import getShipments from '@salesforce/apex/ReportHelper.getShipments';
import getShipments1 from '@salesforce/apex/ReportHelper.getShipments1';
import getLinehauls from '@salesforce/apex/ReportHelper.getLinehauls'; // New Apex method
import getDeliveries from '@salesforce/apex/ReportHelper.getDeliveries';
import getSecureBags from '@salesforce/apex/ReportHelper.getSecureBags';
import getVehicleData from '@salesforce/apex/ReportHelper.getVehicleData';
import getInboundShipments from '@salesforce/apex/ReportHelper.getInboundShipments';

//import updateRecords from '@salesforce/apex/ReportHelper.updateRecords';

export default class JobCreation extends LightningElement {
    @track cardtitle;
   // selectedOption = 'Pickup';
    selectedOption = 'Linehaul';
    @track selectedUser;
    @track selectedAc;
    draftValues=[];
    @track isChecked = false;
    @track assignedTo;
    @track customer;
    @track allPickups =[];
    @track placeholderText = "Search Vehicles";
    @track allShipments = [];
    @track allLinehauls; // Property to store Linehaul records
    @track allInbounds = [];
    @track selectedIds = [];
    @track selectedSIds = [];
    @track selectedLHIds = [];
    @track isPickup=true;
    @track jobWindow=false;
    @track pickupWindow=false;
    @track shipmentWindow=false;
    @track InboundWindow =false;
    @track DeliveryWindow=false;
    @track VehicleDataWindow=false;
    @track SecureBagWindow= false;
    @track linehaulWindow = false; // Flag to control visibility of Linehaul section
    @track escorterId;
    @track allSecureBags;
    @track allDelivery;
    @track allvehicleData;
    @track buttonTitle='Assign';
    @track spin=false;

    handleRefresh() {
        // Reload the page
      location.reload();
    }

    handleDownload() {
        if (!this.allPickups || this.allPickups.length === 0) {
            alert('No records available for download.');
            return;
        }
    
        // Calculate the total number of deliveries
        const totalNumberOfPickups = this.allPickups.length;
    
        // Show a prompt with the total number of deliveries
        const userConfirmation = confirm(
            `Total number of Pickups available for download: ${totalNumberOfPickups}. Do you want to proceed?`
        );
    
        // Exit if the user does not confirm
        if (!userConfirmation) {
            return;
        }
    
        // Define headers and rows for CSV content
        const headers = [
            'Pickup Created Date',
            'Pickup Name',
            'Origin Hub',
            'Shipper Account',
            'Shipper City',
            'Pickup Assign To',
            'Status',
            'Number Of Shipments Picked',
            'Number Of Packages',
        ];
    
        const rows = this.allPickups.map((pk) => [
            pk.Created_Date__c || '',
            pk.Name || '',
            pk.BVC_Origin_Hub__r?.Name || '',
            pk.Shipper_Name__r?.Name || '',
            pk.Shipper_Address__r?.CITY__c || '',
            pk.Pickup_Assigned_To__r
                ? `${pk.Pickup_Assigned_To__r.FirstName || ''} ${pk.Pickup_Assigned_To__r.LastName || ''}`
                : '',
            pk.Pickup_Status__c || '',
            pk.Number_of_Shipments_Picked_Up__c || '',
            pk.Number_of_Packages__c || '',
        ]);
    
        // Generate CSV content
        let csvContent = headers.join(',') + '\n';
        rows.forEach((row) => {
            csvContent += row.join(',') + '\n';
        });
    
        // Convert CSV content to Base64
        const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
        const downloadLink = `data:text/csv;base64,${base64Data}`;
    
        // Create and trigger the download link
        const link = document.createElement('a');
        link.setAttribute('href', downloadLink);
        link.setAttribute('download', 'Pickups_Report.csv');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    handleDownloadSecureBag() {
        if (!this.allSecureBags || this.allSecureBags.length === 0) {
            alert('No records available for download.');
            return;
        }
    
        // Calculate the total number of secure bags
        const totalNumberOfSecureBags = this.allSecureBags.length;
    
        // Show a confirmation prompt with the total number of secure bags
        const userConfirmation = confirm(
            `Total number of secure bags available for download: ${totalNumberOfSecureBags}. Do you want to proceed?`
        );
    
        // Exit if the user does not confirm
        if (!userConfirmation) {
            return;
        }
    
        // Define headers and rows for CSV content
        const headers = [
            'Created Date',
            'Secure Package',
            'Shipping Note Number',
            'Current Scan Hub',
            'Current Scan Location',
            'Vault',
            'Next Dest Hub',
            'Shipment Origin',
            'Shipper Account',
            'Shipment Destination',
            'Consinee Account'
            
           
            
        ];

        const formatDateTime = (dateTimeString) => {
            const options = {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            };
            return new Date(dateTimeString).toLocaleString('en-GB', options);
        };
    
        const rows = this.allSecureBags.map((SSB) => [
            SSB.CreatedDate ? `"${formatDateTime(SSB.CreatedDate)}"` : '', 
            SSB.Secure_Packaging_Identifier__c || '',
            SSB.Shipping_Note_Number__c || '',
            SSB.Current_Scan_Hub__r?.Name || '',
            SSB.Current_Scan_Loction__c || '',
            SSB.Vaults__r?.Name || '',
            SSB.Next_Destination__c || '',
            SSB.Shipment_Origin__c || '',
            SSB.Shipper_Account__c|| '',
            SSB.Destination_Hub__c || '',
            SSB.Consignee_Account__c || '',
           
           
            
        ]);
    
        // Generate CSV content
        let csvContent = headers.join(',') + '\n';
        rows.forEach((row) => {
            csvContent += row.join(',') + '\n';
        });
    
        // Convert CSV content to Base64
        const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
        const downloadLink = `data:text/csv;base64,${base64Data}`;
    
        // Create and trigger the download link
        const link = document.createElement('a');
        link.setAttribute('href', downloadLink);
        link.setAttribute('download', 'Secure_Bag_Report.csv');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
     
    handleDownloadVehicleData() {
        if (!this.allvehicleData || this.allvehicleData.length === 0) {
            alert('No records available for download.');
            return;
        }
    
        // Calculate the total number of vehicle data records
        const totalNumberOfVehicle = this.allvehicleData.length;
    
        // Show a confirmation prompt with the total number of vehicle data records
        const userConfirmation = confirm(
            `Total number of vehicle data records available for download: ${totalNumberOfVehicle}. Do you want to proceed?`
        );
    
        // Exit if the user does not confirm
        if (!userConfirmation) {
            return;
        }
    
        // Define headers and rows for CSV content
        const headers = [
            'User',
            'Vehicle Number',
            'Start KM',
            'End KM',
        ];
    
        const rows = this.allvehicleData.map((VD) => [
            VD.CreatedBy?.Name || '',
            VD.Vehicle_Number__r?.Name || '',
            VD.Start_KM__c || '',
            VD.End_KM__c || '', // Corrected to use End KM
        ]);
    
        // Generate CSV content
        let csvContent = headers.join(',') + '\n';
        rows.forEach((row) => {
            csvContent += row.join(',') + '\n';
        });
    
        // Convert CSV content to Base64
        const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
        const downloadLink = `data:text/csv;base64,${base64Data}`;
    
        // Create and trigger the download link
        const link = document.createElement('a');
        link.setAttribute('href', downloadLink);
        link.setAttribute('download', 'VehicleData_Report.csv');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
     
    handleDownloadLineHaul() {
        if (!this.allLinehauls || this.allLinehauls.length === 0) {
            alert('No records available for download.');
            return;
        }
    
        // Calculate the total number of linehaul records
        const totalNumberOfLinehauls = this.allLinehauls.length;
    
        // Show a confirmation prompt with the total number of linehaul records
        const userConfirmation = confirm(
            `Total number of linehaul records available for download: ${totalNumberOfLinehauls}. Do you want to proceed?`
        );
    
        // Exit if the user does not confirm
        if (!userConfirmation) {
            return;
        }
    
        // Define headers and rows for CSV content
        const headers = [
            'Created Date',
            'AWB Number',
            'Finalised Linehaul Numbers',
            'Linehaul Name',
            'Vehicle',
            'No of Pkgs',
            'No of SN',
            'No of SB',
            'Origin',
            'Next Destination',
            'Linehaul Type',
        ];
    
        // Helper function to format date-time
        const formatDateTime = (dateTimeString) => {
            const options = {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            };
            return new Date(dateTimeString).toLocaleString('en-GB', options);
        };
    
        const rows = this.allLinehauls.map((LH) => [
            LH.CreatedDate ? `"${formatDateTime(LH.CreatedDate)}"` : '', // Enclose in quotes
            LH.AWB_Number__c || '',
            LH.Finalized_Linehaul_Number__c || '',
            LH.Name || '',
            LH.Vehicle_Number__c || '',
            LH.Total_Number_of_Airline_Packages__c || '',
            LH.No_of_Shipment_Notes__c || '',
            LH.No_of_Package__c || '',
            LH.Origin__c || '',
            LH.Destination__c || '',
            LH.Linehaul_Type__c || '',
        ]);
    
        // Generate CSV content
        let csvContent = headers.join(',') + '\n';
        rows.forEach((row) => {
            csvContent += row.join(',') + '\n';
        });
    
        // Convert CSV content to Base64
        const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
        const downloadLink = `data:text/csv;base64,${base64Data}`;
    
        // Create and trigger the download link
        const link = document.createElement('a');
        link.setAttribute('href', downloadLink);
        link.setAttribute('download', 'LineHaul_Report.csv');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    
    handleDownloadDelivery() {
        if (!this.allDelivery || this.allDelivery.length === 0) {
            alert('No records available for download.');
            return;
        }
    
        // Calculate the total number of deliveries
        const totalNumberOfDelivery = this.allDelivery.length;
    
        // Show a confirmation message with the total number of deliveries
        const userConfirmation = confirm(
            `Total deliveries available: ${totalNumberOfDelivery}. Do you want to proceed with downloading the report?`
        );
    
        // If the user confirms, proceed with CSV generation
        if (userConfirmation) {
            console.log('User confirmed the download.');
            this.generateCSV();
        } else {
            console.log('User canceled the download.');
        }
    }
    
    // Separate method for CSV generation
    generateCSV() {
        const headers = [
            'Created Date',
            'Delivery Name',
            'Shipping Note',
            'Net Weight',
            'Gross Weight',
            'Value',
            'Product Description',
            'No Of Secure Bags',
            'Delivery Assign To',
            'Actual Delivery Date Time',
            'Status',
            'Consignee Account',
            'Dest Hub',
            'Dest Address',
            'POD',
            'Origin Hub'
        ];
    
        const formatDateTime = (dateTimeString) => {
            const options = {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            };
            return new Date(dateTimeString).toLocaleString('en-GB', options);
        };
    
        const rows = this.allDelivery.map((DL) => [
            DL.CreatedDate ? formatDateTime(DL.CreatedDate) : '',
            DL.Name || '',
            DL.Shipping_Note_Number__c || '',
            DL.Shipment__r?.Net_Weight__c || '',
            DL.Shipment__r?.Gross_Weight__c || '',
            DL.Shipment__r?.Shipment_Value__c || '',
            DL.Shipment__r?.Multi_Product_Description__c || '',
            DL.Number_of_Secure_Bag__c || '',
            DL.Delivery_Assigned_To__c || '',
            DL.Actual_Delivery_Date_and_Time__c ? formatDateTime(DL.Actual_Delivery_Date_and_Time__c) : '',
            DL.Status__c || '',
            DL.Customer_Name__c || '',
            DL.Destination_Hub__c || '',
            DL.Address__r?.ADDRESS1__c || '',
            DL.POD__c || '',
            DL.Origin_Hub__c || '',
        ]);
    
        let csvContent = headers.map((header) => `"${header}"`).join(',') + '\n';
        rows.forEach((row) => {
            csvContent += row.map((field) => `"${field}"`).join(',') + '\n';
        });
    
        const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
        const downloadLink = `data:text/csv;base64,${base64Data}`;
        const filename = `Delivery_Report_${new Date().toISOString().replace(/[:\-]/g, '').split('.')[0]}.csv`;
    
        const link = document.createElement('a');
        link.setAttribute('href', downloadLink);
        link.setAttribute('download', filename);
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
   
    handleDownloadShipment() {
        if (!this.allShipments || this.allShipments.length === 0) {
            alert('No records available for download.');
            return;
        }
    
        // Calculate the total number of shipments
        const totalNumberOfShipments = this.allShipments.length;
    
        // Show a confirmation prompt with the total number of shipments
        const userConfirmation = confirm(
            `Total number of shipment records available for download: ${totalNumberOfShipments}. Do you want to proceed?`
        );
    
        // Exit if the user does not confirm
        if (!userConfirmation) {
            return;
        }
    
        // Define headers and rows for CSV content
        const headers = [
            'Created Date',
            'Shipping Note',
            'No Of Secure Bags',
            'Tracking Status',
            'Shipper Account',
            'Origin Address City',
            'Origin Hub',
            'Consinee Account',
            'Destination City',
            'Destination Hub',
        ];
    
        const rows = this.allShipments.map((SH) => [
            SH.Shipment_Date__c || '',
            SH.Shipping_Note_Number__c || '',
            SH.Number_of_Secure_Bags__c || '',
            SH.Tracking_Status__c || '',
            SH.Shipper_Name_TMS__r?.Name || '',
            SH.Origin_Address_City__c || '',
            SH.Origin_Hub__r?.Name || '',
            SH.Consignee_Name_TMS__r?.Name || '',
            SH.Destination_Address_City__c || '',
            SH.Destination_Hub__r?.Name || '',
        ]);
    
        // Generate CSV content
        let csvContent = headers.join(',') + '\n';
        rows.forEach((row) => {
            csvContent += row.join(',') + '\n';
        });
    
        // Convert CSV content to Base64
        const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
        const downloadLink = `data:text/csv;base64,${base64Data}`;
    
        // Create and trigger the download link
        const link = document.createElement('a');
        link.setAttribute('href', downloadLink);
        link.setAttribute('download', 'Shipment_Report.csv');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
  
    handleDownloadInboundShipment() {
        if (!this.allInbounds || this.allInbounds.length === 0) {
            alert('No records available for download.');
            return;
        }
    
        // Calculate the total number of shipments
        const totalNumberOfInboundShipments = this.allInbounds.length;
    
        // Show a confirmation prompt with the total number of shipments
        const userConfirmation = confirm(
            `Total number of shipment records available for download: ${totalNumberOfInboundShipments}. Do you want to proceed?`
        );
    
        // Exit if the user does not confirm
        if (!userConfirmation) {
            return;
        }
    
        // Define headers and rows for CSV content
        const headers = [
            'Created Date',
            'Shipping Note',
            'No Of Secure bags',
            'Origin Hub',
            'Customer',
            'Shipper Account',
            'Consinee Account',
            'Destination City',
           
            'Shipment Tracking'
        ];
    
        const rows = this.allInbounds.map((SH) => [
            SH.Shipment_Date__c || '',
            SH.Shipping_Note_Number__c || '',
            SH.Number_of_Secure_Bags__c || '',
            SH.Origin_Hub__r?.Name || '',
            SH.Customer__r.Name || '',
            SH.Shipper_Name_TMS__r?.Name || '',
            SH.Consignee_Name_TMS__r?.Name || '',
            SH.Destination_Address_City__c || '',
            SH.Tracking_Status__c || '',
        ]);
    
        // Generate CSV content
        let csvContent = headers.join(',') + '\n';
        rows.forEach((row) => {
            csvContent += row.join(',') + '\n';
        });
    
        // Convert CSV content to Base64
        const base64Data = btoa(unescape(encodeURIComponent(csvContent)));
        const downloadLink = `data:text/csv;base64,${base64Data}`;
    
        // Create and trigger the download link
        const link = document.createElement('a');
        link.setAttribute('href', downloadLink);
        link.setAttribute('download', 'InboundShipment_Report.csv');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
 
handleChangePlaceholder(event) {
        this.placeholderText = "Search Vehicles"; // Change this to whatever new placeholder you want
    }
    getShipmentRecords() {
        getShipments1().then(res => {
            if (res != null) {
                // Sort the records by CreatedDate in descending order
                res.sort((a, b) => new Date(b.CreatedDate) - new Date(a.CreatedDate));
                
                this.allShipments = res;
                this.totalNumberOfShipments = this.allShipments.length;
                console.log('totalShipments: ' + this.allShipments.length);
                console.log('Id: ' + res[0].Id);
                console.log('Name: ' + res[0].Name);
                
                if (res[0].Destination_Address_Name__c == null) {
                    console.log('Destination_Address_Name__c: ' + res[0].Destination_Address_Name__c);
                } else {
                    console.log('Destination_Address_Name__c: ' + res[0].Destination_Address_Name__c);
                    console.log('Destination_Address_Name__r.City__c: ' + res[0].Destination_Address_Name__r.City__c);
                }
            } else {
                // this.handleShowToast('Error', 'Failed to Load Pickups', 'error'); 
            }
        }).catch(error => {
            // this.handleShowToast('Error', 'Failed to Load Pickups', 'error');
        });
    }
    
    getLinehaulRecords() {
        console.log('inside getLinehaulRecords');
        console.log('inside getLinehaulRecords Search Text :' + this.customer);
    
        getLinehauls({
            searchText: this.customer
        }).then(res => {
            if (res) {
                // Sort the records by CreatedDate in descending order
                res.sort((a, b) => new Date(b.CreatedDate) - new Date(a.CreatedDate));
                
                // Format the CreatedDate and assign it to a new field
                this.allLinehauls = res.map((linehaul) => {
                    // Formatting CreatedDate
                    linehaul.formattedCreatedDate = this.formatDateTime(linehaul.CreatedDate);
                    
                    return linehaul;
                });
                
                this.totalNumberOfLinehauls = this.allLinehauls.length;
                
                // Logging statements
                console.log('totalLinehauls: ' + this.totalNumberOfLinehauls);
                console.log('Id: ' + res[0].Id);
                console.log('Name: ' + res[0].Name);
            } else {
                this.handleShowToast('Error', 'Failed to Load Linehauls', 'error');
            }
        }).catch(error => {
            console.log('Error while performing operation');
            // this.handleShowToast('Error', 'Failed to Load Linehauls', 'error');
        });
    }
    
    // Helper function to format date-time
    formatDateTime(dateTimeString) {
        const options = {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        };
        return new Date(dateTimeString).toLocaleString('en-GB', options);
    }
    
    
jobSave(event)
{
    this.spin=true;
}    
getPickupRecords() {
    getPickups1().then(res => {
        if (res != null) {
            // Log the Created_Date__c values to verify sorting
            res.forEach(record => console.log('Created_Date__c:', record.Created_Date__c));

            this.allPickups = res;
           this.totalNumberOfPickups = this.allPickups.length;
            console.log('Id: ' + res[0].Id);
            console.log('Name: ' + res[0].Name);
        } else {
            // this.handleShowToast('Error', 'Failed to Load Pickups', 'error'); 
        }
    }).catch(error => {
        // this.handleShowToast('Error', 'Failed to Load Pickups', 'error');
    });
}

getPickupRecordsById() {
    console.log('pickup By Id :' + this.customer);
    getPickups({ searchkey: this.customer }).then(res => {
        if (res != null) {
            // Log the Created_Date__c values to verify sorting
            res.forEach(record => console.log('Created_Date__c:', record.Created_Date__c));

            this.allPickups = res;
            this.totalNumberOfPickups = this.allPickups.length;
            console.log('Id: ' + res[0].Id);
            console.log('Name: ' + res[0].Name);
        } else {
            console.log('Pickup getting Error by Search Customer');
            // this.handleShowToast('Error', 'Failed to Load Pickups', 'error'); 
        }
    }).catch(error => {
        console.log('error while performing Operation');
        // this.handleShowToast('Error', 'Failed to Load Pickups', 'error');
    });
}


getShipmentRecordsId()
{
    console.log('inside GetShipment By SSN');
    console.log('SSN :'+this.customer);
    getShipments({searchText:this.customer}).then(res=>{
        if(res)
        {
            this.allShipments = res;
            this.totalNumberOfShipments = this.allShipments.length;
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
        }
        else
        {
            console.log('not records');
          // this.handleShowToast('Error','Failed to Load Shipments','error'); 
        }
    }).catch(error=>{
        console.log('error while performing Operation');
       // this.handleShowToast('Error','Failed to Load Shipments','error');
    });
}
// Inbound Shipment
getInboundShipmentRecordsId()
{
    console.log('inside GetShipment By SSN');
    console.log('SSN :'+this.customer);
    getInboundShipments({searchText:this.customer}).then(res=>{
        if(res)
        {
            this.allInbounds = res;
            this.totalNumberOfInboundShipments = this.allInbounds.length;
            console.log('Id :'+res[0].Id);
            console.log('Name :'+res[0].Name);
        }
        else
        {
            console.log('not records');
          // this.handleShowToast('Error','Failed to Load Shipments','error'); 
        }
    }).catch(error=>{
        console.log('error while performing Operation');
       // this.handleShowToast('Error','Failed to Load Shipments','error');
    });
}


///Delivery//

getDeliveryRecordsId() {
    console.log('inside GetDelivery');
    console.log('Deliveryname:' + this.customer);

    getDeliveries({ searchText: this.customer })
        .then(res => {
            if (res) {
                // Sort the records by CreatedDate in descending order
                res.sort((a, b) => new Date(b.CreatedDate) - new Date(a.CreatedDate));

                // Add formatted fields for CreatedDate and Actual_Delivery_Date_and_Time__c
                res = res.map(record => {
                    return {
                        ...record,
                        formattedCreatedDate: record.CreatedDate
                            ? this.formatDateTime(record.CreatedDate)
                            : 'N/A',
                        formattedDeliveryDateTime: record.Actual_Delivery_Date_and_Time__c
                            ? this.formatDateTime(record.Actual_Delivery_Date_and_Time__c)
                            : 'N/A'
                    };
                });

                this.allDelivery = res;
                this.totalNumberOfDelivery = this.allDelivery.length;
                console.log('totalDelivery: ' + this.totalNumberOfDelivery);
            } else {
                console.log('no records');
                this.handleShowToast('Error', 'No Delivery Records For Today', 'error');
            }
        })
        .catch(error => {
            console.log('error while performing Operation', error);
            this.handleShowToast('Error', 'Error while fetching Delivery Records', 'error');
        });
}

// Helper function to format the date-time string
formatDateTime(dateTimeString) {
    const options = {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    };
    return new Date(dateTimeString).toLocaleString('en-GB', options);
}


///Vehicle Data//

getVehicleRecordsId() {
    console.log('inside GetShipment By SSN');
    console.log('Vehiclename:' + this.customer);
    getVehicleData({ searchText: this.customer }).then(res => {
        if (res) {
            // Sort the records by CreatedDate in descending order
            res.sort((a, b) => new Date(b.CreatedDate) - new Date(a.CreatedDate));
            
            this.allvehicleData = res;
            this.totalNumberOfVehicle = this.allvehicleData.length;
            console.log('VehicleId: ' + res[0].Id);
            console.log('Vehiclename: ' + res[0].Name);
        } else {
            console.log('no records');
            this.handleShowToast('Error', 'No Delivery Records For Today', 'error');
        }
    }).catch(error => {
        console.log('error while performing Operation');
        // this.handleShowToast('Error', 'No Delivery Records For Today', 'error');
    });
}



// Secure Bag//
getSecureBagRecordsId() {
    console.log('inside Get Secure Bag');
    console.log('SbName :' + this.customer);

    getSecureBags({ searchText: this.customer })
        .then(res => {
            if (res && res.length > 0) {
                // Sort the records by CreatedDate in descending order
                res.sort((a, b) => new Date(b.CreatedDate) - new Date(a.CreatedDate));

                // Add formatted fields for CreatedDate
                res = res.map(record => {
                    return {
                        ...record,
                        formattedCreatedDate: record.CreatedDate
                            ? this.formatDateTime(record.CreatedDate)
                            : 'N/A'
                    };
                });

                this.allSecureBags = res;
                this.totalNumberOfSecureBag = this.allSecureBags.length;
                console.log('totalSecureBags: ' + this.totalNumberOfSecureBag);
            } else {
                console.log('No records');
              //  this.handleShowToast('Error', 'No Secure Bag Records For Today', 'error');
            }
        })
        .catch(error => {
            console.log('Error while performing operation', error);
            this.handleShowToast('Error', 'Error while fetching Secure Bag Records', 'error');
        });
}





/*
changeSSN(event)
{
    console.log('inside SSN');
     const inputValue = event.target.value;
        console.log('Input Value:', inputValue);       
        const inputName = event.target.name;
        console.log('Input Name:', inputName); 
        this.customer = inputValue;  
        if(inputName=='ssn' && this.selectedOption=='Delivery' && this.customer!='')
        {
            console.log('searching for Shipment customer');
            this.allShipments=null;
           // this.customer = inputValue;
            this.getShipmentRecordsId();
        }      
        if(inputValue=='')
        {
            this.getShipmentRecords();
        }   
}
changeSSN1(event)
{
    console.log('inside Finalised Linehaul Numbers');
     const inputValue = event.target.value;
        console.log('Input Value:', inputValue);       
        const inputName = event.target.name;
        console.log('Input Name:', inputName); 
         this['Finalised Linehaul Numbers'] = inputValue; // Fixed line here 
        if(inputName=='Finalised Linehaul Numbers' && this.selectedOption=='Linehaul' && this['Finalised Linehaul Numbers']!='')
        {
            console.log('searching for Shipment customer');
            this.getLinehauls=null;
           // this.customer = inputValue;
            this.getLinehaulsRecordsId();
        }      
        if(inputValue=='')
        {
            this.getLinehaulsRecords();
        }   
}
*/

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

        if(inputName=='Deliveryname' && this.selectedOption=='Delivery' && this.customer!='')
        {
            console.log('searching for Delivery');
            this.allDelivery=null;
           // this.customer = inputValue;
            this.getDeliveryRecordsId();
        }         
        
        if(inputName=='Vehiclename' && this.selectedOption=='VehicleData' && this.customer!='')
            {
                console.log('searching for Vehicle');
                this.allvehicleData=null;
               // this.customer = inputValue;
                this.getVehicleRecordsId();
            }  


        if(inputName=='ssn' && this.selectedOption=='Shipments' && this.customer!='')
        {
            console.log('searching for Shipment');
            this.allShipments=null;
            //this.customer = inputValue;
            this.getShipmentRecordsId();
        }  
        
        if(inputName=='InboundShipment' && this.selectedOption=='InboundShipment' && this.customer!='')
            {
                console.log('searching for Shipment');
                this.allInbounds=null;
                //this.customer = inputValue;
                this.getInboundShipmentRecordsId();
            } 

        if(inputName=='SbName' && this.selectedOption=='SecureBags' && this.customer!='')
        {
            console.log('searching for Serure Bags');
            this.allSecureBags=null;
            //this.customer = inputValue;
            console.log('searching for Inputvalue' +this.customer);
            this.getSecureBagRecordsId();
        }         

        if(this.customer=='')
        {
            console.log('Customer CLeared ');
                this.getPickupRecords();
                this.getSecureBagRecordsId();
                this.getShipmentRecords();
                this.getShipmentRecordsId(); 
                this.getInboundShipmentRecordsId();
                this.getLinehaulRecords();
                this.getDeliveryRecordsId();
                this.getSecureBagRecordsId();
                this.getVehicleRecordsId();

        }
}
handlecheckbox(event)
{
   const  changedValue = event.target.checked;
    console.log('changed changedValue :'+changedValue);
    const selectedId = event.target.dataset.recordId;
    console.log('select id :'+selectedId);
   // if(changedValue == true && this.selectedOption=='Pickup')
  // {
     //   this.selectedIds.push(selectedId); 
  // }
  // if(changedValue != true && this.selectedOption=='Pickup')
  // {
    //    const index = this.selectedIds.indexOf(selectedId);
     //  this.selectedIds.splice(index, 1);
  // } 

    if(changedValue ==true && this.selectedOption=='Delivery')
    {
        this.selectedSIds.push(selectedId); 
    }
    if(changedValue !=true && this.selectedOption=='Delivery')
    {
        const index = this.selectedSIds.indexOf(selectedId);
        this.selectedSIds.splice(index, 1);
    }
    
    if(changedValue ==true && this.selectedOption=='Linehaul')
    {
        this.selectedLHIds.push(selectedId); 
    }
    if(changedValue !=true && this.selectedOption=='Linehaul')
    {
        const index = this.selectedLHIds.indexOf(selectedId);
        this.selectedLHIds.splice(index, 1);
    }    

    console.log(' this.selectedIds :'+ this.selectedIds);
    console.log(' this.selectedSIds :'+ this.selectedSIds);
    console.log(' this.selectedLHIds :'+ this.selectedLHIds);

}
connectedCallback()
{
    // this.pickupWindow=true;
    this.linehaulWindow=true;
    this.getPickupRecords();
    this.getPickupRecordsById();
    this.currentDateTime = new Date().toISOString();
    this.getShipmentRecords();
   // this.getShipmentRecordsId();
    this.getLinehaulRecords(); // Call method to retrieve Linehaul records
    this.getDeliveryRecordsId();
    this.getVehicleRecordsId();
    this.getSecureBagRecordsId();
    this.getInboundShipmentRecordsId();
    this.cardtitle = this.selectedOption +' Assignment';
    console.log(' 12ABC cardtitle :'+this.cardtitle);
}
    get options() {
     return [{ label: 'Pickup', value: 'Pickup' },{ label: 'Shipments', value: 'Shipments' },{ label: 'Secure Bag', value: 'SecureBags' },{ label: 'Delivery', value: 'Delivery' },{ label: 'Linehaul', value: 'Linehaul' },{ label: 'Vehicle Data', value: 'VehicleData' },{ label: 'Inbound Shipment', value: 'InboundShipment' }];
      //  return [{ label: 'Trip Allocation', value: 'Trip Allocation' }];
    }
    handleRowSelection(event)
    {

    }
    handleChange(event) {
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
           this.DeliveryWindow=false;
           this.SecureBagWindow=false;
           this.pickupWindow=true;
           this.linehaulWindow=false;
           this.VehicleDataWindow=false;
           this.InboundWindow=false;
           this.assignedTo=null;
           this.getPickupRecordsById();
          
       }
       if(this.selectedOption=='Linehaul')
       {
           this.selectedSIds=[];
           this.selectedIds=[];
           this.shipmentWindow=false;
           this.DeliveryWindow=false;
           this.SecureBagWindow=false;
           this.pickupWindow=false;
           this.linehaulWindow=true;
           this.VehicleDataWindow=false;
           this.InboundWindow=false;
           this.assignedTo=null;
           // this.getPickupRecords();
           // this.getShipmentRecords();
            this.getLinehaulRecords();  
            //this.getSecureBagRecordsId();
           // this.getDeliveryRecordsId();         
       }
       if(this.selectedOption=='Shipments')
       {
        console.log('inside Shipment');
        this.selectedSIds=[];
        this.selectedLHIds=[];
        this.shipmentWindow=true;
        this.DeliveryWindow=false;
        this.SecureBagWindow=false;
        this.pickupWindow=false;
        this.linehaulWindow=false;
        this.VehicleDataWindow=false;
        this.InboundWindow=false;
        this.assignedTo=null;   
      //  this.getPickupRecords();
        this.getShipmentRecords();
       // this.getLinehaulRecords(); 
       // this.getSecureBagRecordsId();
      //  this.getDeliveryRecordsId();            
        
       }
       //Inound Shipment
       if(this.selectedOption=='InboundShipment')
        {
         console.log('inside Shipment');
         this.selectedSIds=[];
         this.selectedLHIds=[];
         this.shipmentWindow=false;
         this.DeliveryWindow=false;
         this.SecureBagWindow=false;
         this.pickupWindow=false;
         this.linehaulWindow=false;
         this.VehicleDataWindow=false;
         this.InboundWindow=true;
         this.assignedTo=null;   
       //  this.getPickupRecords();
         this.getInboundShipmentRecordsId();
        // this.getLinehaulRecords(); 
        // this.getSecureBagRecordsId();
       //  this.getDeliveryRecordsId();            
         
        }
     //Secure Bag
     if(this.selectedOption=='SecureBags')
     {
         this.selectedSIds=[];
         this.selectedIds=[];
         this.shipmentWindow=false;
         this.DeliveryWindow=false;
         this.pickupWindow=false;
         this.SecureBagWindow=true;
         this.linehaulWindow=false;
         this.VehicleDataWindow=false;
         this.InboundWindow=false;
         this.assignedTo=null;
         // this.getPickupRecords();
         // this.getShipmentRecords();
          this.getSecureBagRecordsId();
          //this.getDeliveryRecordsId();
         // this.getLinehaulRecords();           
     }

       //Delivery//
       if(this.selectedOption=='Delivery')
       {
        console.log('inside Delivery 1');
        this.selectedSIds=[];
        this.selectedLHIds=[];
        this.shipmentWindow=false;
        this.DeliveryWindow=true;
        this.SecureBagWindow=false;
        this.pickupWindow=false;
        this.linehaulWindow=false;
        this.VehicleDataWindow=false;
        this.InboundWindow=false;
        this.assignedTo=null;   
      //  this.getPickupRecords();
        this.getDeliveryRecordsId();
       
       }
       if(this.selectedOption=='VehicleData')
        {
            this.selectedSIds=[];
            this.selectedIds=[];
            this.shipmentWindow=false;
            this.DeliveryWindow=false;
            this.SecureBagWindow=false;
            this.pickupWindow=false;
            this.linehaulWindow=false;
            this.VehicleDataWindow=true;
            this.InboundWindow=false;
            this.assignedTo=null;
            
             this.getVehicleRecordsId();  
                    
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
    // pickup assignment block
assignPickups(event)
{
    console.log('selectedIds :'+this.selectedIds);
    console.log('selectedIds :'+this.selectedIds);
    console.log('this.assignedTo :'+this.assignedTo);
    for(var x=1;x<this.selectedIds;x++)
    {
        console.log('Value '+x);
    }
   // if((this.selectedIds.length>0 || this.selectedSIds.length>0) && this.assignedTo!='' && (this.assignedTo!=null))
    if(this.selectedIds.length>0 || this.selectedSIds.length>0)
    {
        this.jobWindow=true;

    }
    else
    {
        if(this.assignedTo==null || this.assignedTo=='')
        {
            this.handleShowToast('Error','Assigned To not Empty','error');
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

closeModal(event)
{
    this.spin=true;
    this.jobWindow=false;
    this.pickupWindow=false;
    this.shipmentWindow=false;
    
    this.linehaulWindow=true;
    this.selectedOption='Linehaul';
} 
saveJob(event)
{
    console.log('inside saveJob');
    this.jobWindow=false; 
    this.pickupWindow=false;
    this.shipmentWindow=false;
   
    this.linehaulWindow=true;
    this.selectedOption='Linehaul';
} 
handleSuccess(event)
{
    this.spin=true;
        const recordId = event.detail.id;
        console.log('New record ID:', recordId);
    console.log('selectedIds :'+this.selectedIds);
    console.log('selectedSIds :'+this.selectedSIds);
    console.log('selectedLHIds :'+this.selectedLHIds);
    console.log('this.assignedTo :'+this.assignedTo);
    // if(((this.selectedIds.length>0 || this.selectedSIds.length>0) && this.assignedTo!='' && (this.assignedTo!=null)) || this.selectedLHIds.length>0)
    if(this.selectedIds.length>0 || this.selectedSIds.length>0 || this.selectedLHIds.length>0)
    {
        this.jobWindow=false;
        updateRecords({
            pickupIds:this.selectedIds,
            userId : this.assignedTo,
            shipIds:this.selectedSIds,
            LHIds : this.selectedLHIds,
            fleetxJobId : recordId
        }).then(result=>{
            if(result==true)
            {
               // window.alert('Job Created Successfully');
                console.log('success');
                this.handleShowToast('Success',this.selectedOption+' Assigned Successfully','success');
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

    }
} 
}