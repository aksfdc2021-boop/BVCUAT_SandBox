import { LightningElement, wire, track } from 'lwc';
import getPendingShipments from '@salesforce/apex/ShipmentApprovalController.getPendingShipments';
import approveShipments from '@salesforce/apex/ShipmentApprovalController.approveShipments';
import rejectShipments from '@salesforce/apex/ShipmentApprovalController.rejectShipments';
import updateExtraCharge from '@salesforce/apex/ShipmentApprovalController.updateExtraCharge';
import { refreshApex } from '@salesforce/apex';

const columns = [
    { label: 'Shipping Note', fieldName: 'Shipping_Note_Number__c', type: 'text' },
    { label: 'Special Movement Type', fieldName: 'Transport_Type__c', type: 'text' },
    { label: 'Special Movement Charges', fieldName: 'Extra_Charge__c', type: 'currency', editable: true, cellAttributes: { alignment: 'left' } },
    { label: 'From City', fieldName: 'Origin_Address_City__c', type: 'text' },
    { label: 'To City', fieldName: 'Destination_Address_City__c', type: 'text' },
    { label: 'Billing Party Name', fieldName: 'CustomerName', type: 'text' }
];

export default class ShipmentApproval extends LightningElement {
    @track shipments;
    @track error;
    @track columns = columns;
    @track draftValues = [];
    @track selectedShipments = [];
    @track isLoading = false;

    @wire(getPendingShipments)
    wiredShipments(result) {
        this.shipmentsResult = result;
        const { error, data } = result;
        if (data) {
            this.shipments = data.map(shipment => {
                return { 
                    ...shipment, 
                    CustomerName: shipment.Customer__r ? shipment.Customer__r.Name : '' // Check for null
                };
            });
            this.error = undefined;
        } else if (error) {
            this.error = error.body.message;
            this.shipments = undefined;
        }
    }

    handleRowSelection(event) {
        const selectedRows = event.detail.selectedRows;
        this.selectedShipments = selectedRows.map(row => row.Id);
    }

    handleSave(event) {
        this.isLoading = true;
        const updatedFields = event.detail.draftValues;
        console.log('Updated Fields:', updatedFields);

        const filteredUpdatedFields = updatedFields.filter(field => this.selectedShipments.includes(field.Id));
        console.log('Filtered Updated Fields:', filteredUpdatedFields);

        const promises = filteredUpdatedFields.map(field => {
            return updateExtraCharge({ shipmentId: field.Id, extraCharge: field.Extra_Charge__c });
        });

        Promise.all(promises)
            .then(() => {
                this.draftValues = [];
                return refreshApex(this.shipmentsResult);
            })
            .then(() => {
                this.isLoading = false;
            })
            .catch(error => {
                this.error = error.body.message;
                this.isLoading = false;
                console.error('Error updating records:', error);
            });
    }

    handleApprove() {
        approveShipments({ shipmentIds: this.selectedShipments })
            .then(() => {
                this.selectedShipments = [];
                this.refreshPage();
            })
            .catch(error => {
                this.error = error.body.message;
            });
    }

    handleReject() {
        rejectShipments({ shipmentIds: this.selectedShipments })
            .then(() => {
                this.selectedShipments = [];
                this.refreshPage();
            })
            .catch(error => {
                this.error = error.body.message;
            });
    }

    refreshPage() {
        window.location.reload();
    }

    get isButtonDisabled() {
        return this.selectedShipments.length === 0;
    }
}