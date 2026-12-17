// JS Controller with Pagination Support and Validations
import { LightningElement, wire, track } from 'lwc';
import getBillingShipments from '@salesforce/apex/BillingReportHelper.getBillingShipments';
import updateShipmentFields from '@salesforce/apex/BillingReportHelper.updateShipmentFields';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

const COLUMNS = [
    { label: 'Customer', fieldName: 'CustomerName', type: 'text', cellAttributes: { alignment: 'Left' } },
    { label: 'Shipment Name', fieldName: 'Shipping_Note_Number__c', type: 'text', cellAttributes: { alignment: 'Left' } },
    { label: 'Shipment Date', fieldName: 'Shipment_Date__c', type: 'text', cellAttributes: { alignment: 'Left' } },
    { label: 'Gross Weight (Entered)', fieldName: 'Gross_Weight__c', type: 'number', cellAttributes: { alignment: 'center' } },
    { label: 'Net Weight', fieldName: 'Net_Weight__c', type: 'number', cellAttributes: { alignment: 'center' } },
    { label: 'Excess Gross Weight', fieldName: 'Excess_Gross_Weight__c', type: 'boolean', cellAttributes: { alignment: 'center' } },
    { label: 'Thershold Exceeded', fieldName: 'Threshold_Exceeded__c', type: 'boolean', cellAttributes: { alignment: 'center' } },
    { label: 'Shipment Value Mismatched', fieldName: 'Shipment_Value_Mismatched__c', type: 'boolean', cellAttributes: { alignment: 'center' } },
    { label: 'Shipper and Consignee Account Mismatch', fieldName: 'Billing_Shipping_Account_Mismatch__c', type: 'boolean', cellAttributes: { alignment: 'center' } },
    { label: 'Origin Hub', fieldName: 'OriginHub', type: 'text',cellAttributes: { alignment: 'center' } },
    { label: 'Final Gross Weight', fieldName: 'Gross_Weight__c', type: 'number', editable: true, cellAttributes: { alignment: 'center' } },
    { label: 'File Attached', fieldName: 'Has_File__c', type: 'boolean', cellAttributes: { alignment: 'center' } },
     { label: 'Verified For Billing', fieldName: 'Verified_for_Billing__c', type: 'boolean', editable: true, cellAttributes: { alignment: 'center' } },
    {
        label: 'File Upload',
        type: 'button',
        typeAttributes: {
            label: 'Reference Photo',
            name: 'upload_file',
            variant: 'brand'
        },
        cellAttributes: { alignment: 'center' }
    }
];

export default class HubShipmentReport extends LightningElement {
    @track shipments = [];
    @track columns = COLUMNS;
    @track draftValues = [];
    @track showUploader = false;
    @track currentRecordId = null;
    @track isLoading = false;
    @track currentPage = 1;
    @track pageSize = 50;
    @track totalShipments = 0;


    searchText = '';

    connectedCallback() {
        this.loadData();
    }

    handleSearch(event) {
        this.searchText = event.target.value;
        this.currentPage = 1;
        this.loadData();
    }
   
    get isPreviousDisabled() {
    return this.currentPage === 1;
}

get isNextDisabled() {
    return this.shipments.length < this.pageSize;
}

    loadData() {
    const offsetSize = (this.currentPage - 1) * this.pageSize;
    getBillingShipments({
        searchText: this.searchText,
        offsetSize: offsetSize,
        pageSize: this.pageSize
    })
    .then(result => {
        this.totalShipments = result.totalCount || 0;
        this.shipments = (result.records || []).map(wrapper => {
            return {
                ...wrapper.shipment,
                Has_File__c: wrapper.hasFile,
                CustomerName: wrapper.customerName,
                OriginHub: wrapper.originHub
                
            };
        });
    })
    .catch(error => {
        this.showToast('Error', error.body?.message || 'Unknown error', 'error');
    });
}

    handlePrevious() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadData();
        }
    }

    handleNext() {
        if (this.shipments.length === this.pageSize) {
            this.currentPage++;
            this.loadData();
        }
    }

    handleSave(event) {
        this.isLoading = true;
        const updates = event.detail.draftValues;
        const shipmentMap = new Map(this.shipments.map(item => [item.Id, item]));

        const zeroWeightRows = updates.filter(update => {
            return update.Gross_Weight__c !== undefined && Number(update.Gross_Weight__c) === 0;
        });

        if (zeroWeightRows.length > 0) {
            this.showToast('Validation Error', 'Final Gross Weight cannot be 0. Please enter a valid value.', 'error');
            this.isLoading = false;
            return;
        }

        const invalidVerificationRows = updates.filter(update => {
            if (update.Verified_for_Billing__c !== true) return false;
            const originalRecord = shipmentMap.get(update.Id);
            if (!originalRecord) return true;
            const grossWeight = update.Gross_Weight__c !== undefined ? Number(update.Gross_Weight__c) : Number(originalRecord.Gross_Weight__c);
            return !grossWeight || grossWeight === 0;
        });

        if (invalidVerificationRows.length > 0) {
            this.showToast('Validation Error', 'You cannot check "Verified for Billing" unless Final Gross Weight is greater than 0.', 'error');
            this.isLoading = false;
            return;
        }

        const invalidWeightComparisonRows = updates.filter(update => {
            const originalRecord = shipmentMap.get(update.Id);
            if (!originalRecord) return false;
            const grossWeight = update.Gross_Weight__c !== undefined ? Number(update.Gross_Weight__c) : Number(originalRecord.Gross_Weight__c);
            const netWeight = originalRecord.Net_Weight__c;
            return netWeight !== undefined && grossWeight < netWeight;
        });

        if (invalidWeightComparisonRows.length > 0) {
            this.showToast('Validation Error', 'Final Gross Weight cannot be less than Net Weight.', 'error');
            this.isLoading = false;
            return;
        }

        const rowsWithoutFile = updates.filter(update => {
            if (update.Verified_for_Billing__c === true) return false;
            const originalRecord = shipmentMap.get(update.Id);
            return !originalRecord?.Has_File__c;
        });

        if (rowsWithoutFile.length > 0) {
            this.showToast('Validation Error', 'Cannot save the record. Reference photo must be uploaded.', 'error');
            this.isLoading = false;
            return;
        }

        const missingFieldsForVerificationRows = updates.filter(update => {
            if (update.Verified_for_Billing__c !== true) return false;
            const originalRecord = shipmentMap.get(update.Id);
            if (!originalRecord) return true;
            const grossWeight = update.Gross_Weight__c !== undefined ? Number(update.Gross_Weight__c) : Number(originalRecord.Gross_Weight__c);
            const netWeight = originalRecord.Net_Weight__c;
            const shipmentValue = originalRecord.Shipment_Value__c;
            return !grossWeight || grossWeight === 0 || netWeight == null || shipmentValue == null;
        });

        if (missingFieldsForVerificationRows.length > 0) {
            this.showToast('Validation Error', 'Cannot mark "Verified for Billing" unless Final Gross Weight, Net Weight, and Shipment Value are all present.', 'error');
            this.isLoading = false;
            return;
        }

        const mergedUpdates = updates.map(update => {
            const original = shipmentMap.get(update.Id);
            return { ...original, ...update };
        });

        updateShipmentFields({ shipmentUpdates: mergedUpdates })
            .then(() => {
                this.showToast('Success', 'Shipment updated', 'success');
                this.draftValues = [];
                this.loadData();
            })
            .catch(error => {
                this.showToast('Error updating shipments', error.body.message, 'error');
            })
            .finally(() => {
                this.isLoading = false;
            });
    }

    handleRowAction(event) {
        const actionName = event.detail.action.name;
        const row = event.detail.row;
        if (actionName === 'upload_file') {
            this.currentRecordId = row.Id;
            this.showUploader = true;
        }
    }

    handleUploadFinished(event) {
        this.isLoading = true;
        this.showToast('Success', 'File uploaded successfully', 'success');
        this.showUploader = false;
        this.currentRecordId = null;
        setTimeout(() => {
            this.loadData();
            this.isLoading = false;
        }, 800);
    }

    closeModal() {
        this.showUploader = false;
        this.currentRecordId = null;
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}