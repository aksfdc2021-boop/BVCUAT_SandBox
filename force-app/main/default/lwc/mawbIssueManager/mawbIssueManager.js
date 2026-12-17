import { LightningElement, track, wire } from 'lwc';
import getMAWBList from '@salesforce/apex/MAWBIssueController.getMAWBList';
import createMAWB from '@salesforce/apex/MAWBIssueController.createMAWB';
import updateMAWB from '@salesforce/apex/MAWBIssueController.updateMAWB';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';

import { refreshApex } from '@salesforce/apex';

export default class MawbIssueManager extends NavigationMixin(LightningElement) {

    view = 'LIST';

    @track records = [];
    @track record = {};

    filters = {};

    selectedPortId;
    selectedPortName;
    selectedCustomerId;
    selectedCustomerName;
    selectedAddressId;

    isLoading = false;

    wiredResult;

    @wire(getMAWBList)
    wiredMAWB(result) {

        this.wiredResult = result; // 🔥 VERY IMPORTANT

        if(result.data){
            this.records = result.data.map(row => {
                return {
                    ...row,
                    portNameSafe: row.Port_Code__r ? row.Port_Code__r.Name : ''
                };
            });
        } else if(result.error){
            console.error(result.error);
        }
    }

    // ================= VIEW =================
    get isListView() {
        return this.view === 'LIST';
    }

    get isFormView() {
        return this.view === 'NEW' || this.view === 'EDIT';
    }

    get formTitle() {
        return this.view === 'NEW' ? 'MAWB Issue - New Record' : 'MAWB Issue - Edit Record';
    }

    get isEdit() {
        return this.view === 'EDIT';
    }

    get isSave(){
        return this.view === 'NEW';
    }

    // ================= INIT =================
    connectedCallback() {
        //this.loadData();
    }
    /*
    loadData() {
        getMAWBList()
            .then(data => {
                console.log('fetched Data : ',JSON.stringify(data));
                // 🔥 FORCE NEW ARRAY REFERENCE
                this.records = [...data.map(row => {
                    return {
                        ...row,
                        portNameSafe: row.Port_Code__r ? row.Port_Code__r.Name : ''
                    };
                })];
            })
            .catch(error => {
                console.error('Error loading data:', error);
            });
    }
    */
    // ================= NAVIGATION =================
    handleNew() {
        this.view = 'NEW';
        this.record = {
            Issue_Date__c: new Date().toISOString().slice(0,10),
            Service_Network__c: 'BVCL'
        };
    }

    handleEdit(event) {
        const id = event.target.dataset.id;

        const selected = this.records.find(r => r.Id === id);

        // clone to avoid direct mutation
        this.record = JSON.parse(JSON.stringify(selected));
        console.log('Selected record to edit == '+this.record);
        // 🔥 FIX START (VERY IMPORTANT)

        // Port
        // 🔥 ADD THIS
        this.selectedPortCode = selected.Port_Code__r?.Name;
        this.selectedPortId = selected.Port_Code__c;
        this.selectedPortName = selected.Port_Name__c;
        this.selectedPortCountry = selected.Country__c;
        console.log('this.selectedPortId on edit == '+this.selectedPortId);
        console.log('this.selectedPortName on edit == '+this.selectedPortName);
        console.log('this.selectedPortCountry on edit == '+this.selectedPortCountry);
        // Shipper
        this.selectedShipper = selected.Shipper__r?.Name;
        this.selectedShipperAddress = selected.Shipper_Address__c;
        
        console.log('this.selectedShipper on edit == '+this.selectedShipper);
        // Consignee
        this.selectedConsignee = selected.Consignee__r?.Name;
        this.selectedConsigneeAddress = selected.Consignee_Address__c;
        console.log('this.selectedConsignee on edit == '+this.selectedConsignee);

        this.selectedMAWB = selected.MAWB_Number__c;
        // 🔥 FIX END

        this.view = 'EDIT';
    }

    handleCancel() {
        this.view = 'LIST';
    }

    // ================= FORM =================
    handleChange(event) {
        const field = event.target.name;
        this.record[field] = event.target.value;
    }

    handleLookupSelect(event) {

        const recordId = event.detail.rec?.text;
        const recordValue = event.detail.rec?.val;

        const extra1 = event.detail.rec?.extra1;
        const extra2 = event.detail.rec?.extra2;    

        const type = event.currentTarget.dataset.type;
        
        switch(type) {

            case 'PortCode':
                this.record = {
                    ...this.record,
                    Port_Code__c: recordId,
                    Port_Name__c: extra1,
                    Country__c: extra2
                };

                this.selectedPortId = recordId; 
                this.selectedPortName = extra1;
                this.selectedPortCountry = extra2;

                console.log('Selected Port Name:', this.selectedPortName);
                console.log('Selected Port Country Name :', this.selectedPortCountry);
                break;
            
            case 'Shipping':
                this.record = {
                    ...this.record,
                    Shipper__c: recordId
                };
                this.selectedCustomerId = recordId;
                break;

            case 'ShippingAddress':
                this.record = {
                    ...this.record,
                    Shipper_Address__c: recordValue
                };
                this.selectedAddressId = recordId;
                break;

            case 'Consignee':
                this.record = {
                    ...this.record,
                    Consignee__c: recordId
                };

                this.selectedCustomerName = recordValue;

                console.log('Selected Consignee Name:', this.selectedCustomerName);
                break;

            case 'ConsigneeAddress':
                this.record = {
                    ...this.record,
                    Consignee_Address__c: recordValue 
                };
                break;
            
            case 'MAWBNO':
                this.record = {
                    ...this.record,
                    MAWB_Number__c: recordValue 
                };
                break;
            

        }


        console.log('Updated Record:', JSON.stringify(this.record));
    }

    // ================= SAVE =================
    handleSave() {

        console.log('Saving Record:', JSON.stringify(this.record));
        // Basic validation
        
        if(!this.record.MAWB_Number__c){
            this.showError('MAWB Number is required.');
            return;
        }

        if(this.view === 'NEW') {
            this.isLoading = true;
            createMAWB({ rec: this.record })
                .then(result => {
                    this.isLoading = false;
                    console.log('Created Record Id:', result);

                    this.records = [
                        {
                            ...this.record,
                            Id: result
                        },
                        ...this.records
                    ];

                    this.showSuccess('MAWB Issued record created Successfully');
                    this.afterSave();
                })
                .catch(error => {
                    this.isLoading = false;
                    console.error('Create Error:', error);
                    alert(error?.body?.message || 'Error creating record');
                });

        } else {
            this.isLoading = true;
            updateMAWB({ rec: this.record })
                .then(() => {
                    this.isLoading = false;
                    console.log('Record Updated');

                    // 🔥 Replace updated record
                    this.records = this.records.map(r => 
                        r.Id === this.record.Id ? { ...this.record } : r
                    );

                    this.showSuccess('Record Updated.');
                    this.afterSave();
                })
                .catch(error => {
                    this.isLoading = false;
                    console.error('Update Error:', error);
                    alert(error?.body?.message || 'Error updating record');
                });
        }
    }

    afterSave() {
        this.view = 'LIST';
        this.record = {};
        refreshApex(this.wiredResult);
        
    }

    // ================= FILTER =================
    /*handleFilter(event){
        this.filters[event.target.dataset.field] = event.target.value;
        this.loadData();
    }
    */
    networkOptions = [
        { label: 'BVCL', value: 'BVCL' }
    ];

    partnerOptions = [{label:'DHL',value:'DHL'},{label:'FEDEX',value:'FEDEX'},{label:'UPS',value:'UPS'}];
    

    handleCreateHAWB() {

        // 🔥 STORE FLAG
        sessionStorage.setItem('fromMAWB', 'true');


        this[NavigationMixin.Navigate]({
            type: 'standard__navItemPage',
            attributes: {
                apiName: 'ieShipCreateForm' // ⚠️ your tab API name
            }
        });
    }

    showError(message) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Error',
                message: message,
                variant: 'error'
            })
        );
    }

    showSuccess(message) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Success',
                message: message,
                variant: 'success'
            })
        );
    }

}