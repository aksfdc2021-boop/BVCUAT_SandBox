import { LightningElement, wire, track } from 'lwc';
import getVaultShipments from '@salesforce/apex/VaultShipmentController.getVaultShipments';
import generateVaultShipmentLabels from '@salesforce/apex/VaultShipmentController.generateVaultShipmentLabels';

export default class BulkVaultGenerate extends LightningElement {
    @track shipments = [];
    @track selectedShipments = [];
    @track isLoading = false;

    columns = [
        { label: 'Name', fieldName: 'Name' },
        { label: 'Customer', fieldName: 'CustomerName' },
        { label: 'Billing Account', fieldName: 'BillingAccountName' },
        { label: 'Secure Bag', fieldName: 'Secure_Bags__c' }

    ];

    @wire(getVaultShipments)
    wiredShipments({ error, data }) {
        if (data) {
            this.shipments = data.map(s => ({
                ...s,
                CustomerName: s.Customer__r ? s.Customer__r.Name : '',
                BillingAccountName: s.Billing_Account__r ? s.Billing_Account__r.Name : ''
            }));
            console.log('Shipments loaded:', this.shipments);
        } else if (error) {
            console.error('Error loading shipments:', error);
        }
    }

    handleRowSelection(event) {
        this.selectedShipments = event.detail.selectedRows.map(row => row.Id);
        console.log('Selected Shipments:', this.selectedShipments);
    }

    async handleGenerateLabel() {
        if (this.selectedShipments.length === 0) {
            alert('Please select at least one shipment.');
            return;
        }

        this.isLoading = true;
        try {
            const url = await generateVaultShipmentLabels({ shipmentIds: this.selectedShipments });
            console.log('Generated Label URL:', url);
            window.open(url, '_blank');
        } catch (error) {
            console.error('Error generating labels:', error);
            alert('Error generating labels. Please contact your administrator.');
        } finally {
            this.isLoading = false;
        }
    }

    get hasShipments() {
        return this.shipments && this.shipments.length > 0;
    }

    get hasSelectedShipments() {
        return this.selectedShipments && this.selectedShipments.length > 0;
    }

    get hideCheckbox() {
        return false;
    }

    get showRowNumber() {
        return true;
    }
}