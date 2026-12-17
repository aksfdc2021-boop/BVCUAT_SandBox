import { LightningElement, wire, track } from 'lwc';
import getPendingApprovals from '@salesforce/apex/AccountApprovalController.getPendingApprovals';
import approveAccounts from '@salesforce/apex/AccountApprovalController.approveAccounts';
import rejectAccounts from '@salesforce/apex/AccountApprovalController.rejectAccounts';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

const columns = [
    { label: 'Account Name', fieldName: 'Name' },
    { label: 'New Account Owner', fieldName: 'newOwnerFullName', type: 'text' }, // Single Label for Full Name
    { label: 'Old Account Owner', fieldName: 'Customer_Owner__c' },
    { label: 'Requested By', fieldName: 'requestedBy',type: 'text' }
];

export default class BulkApproveLWC extends LightningElement {
    @track accounts = [];
    @track selectedRecords = [];
    @track wiredAccountsResult; // Store wire result for refresh
    @track isLoading = false; // Spinner state
    columns = columns;

    @wire(getPendingApprovals)
    wiredAccounts(result) {
        this.wiredAccountsResult = result; // Store response for refreshApex
        if (result.data) {
            console.log('Fetched Accounts:', result.data); // Debugging
            this.accounts = result.data.map(account => ({
                ...account,
                newOwnerFullName: account.Owner_Change__r 
                    ? `${account.Owner_Change__r.FirstName}\n${account.Owner_Change__r.LastName}` 
                    : 'N/A',
                    requestedBy: account.LastModifiedBy ? account.LastModifiedBy.Name : 'N/A'
            }));
        } else if (result.error) {
            console.error('Error fetching accounts:', result.error);
            this.showToast('Error', 'Error fetching approval requests', 'error');
        }
    }

    handleRowSelection(event) {
        this.selectedRecords = event.detail.selectedRows.map(row => row.Id);
    }

    handleApprove() {
        if (this.selectedRecords.length === 0) {
            this.showToast('Error', 'No records selected', 'error');
            return;
        }
        this.isLoading = true;
        approveAccounts({ accountIds: this.selectedRecords })
            .then(() => {
                this.showToast('Success', 'Records approved successfully', 'success');
                return refreshApex(this.wiredAccountsResult);
            })
            .finally(() => {
                this.isLoading = false;
            })
            .catch(error => {
                console.error('Error approving records:', error);
                this.showToast('Error', 'Error approving records', 'error');
            });
    }

    handleReject() {
        if (this.selectedRecords.length === 0) {
            this.showToast('Error', 'No records selected', 'error');
            return;
        }
        this.isLoading = true;
        rejectAccounts({ accountIds: this.selectedRecords })
            .then(() => {
                this.showToast('Success', 'Records rejected successfully', 'success');
                return refreshApex(this.wiredAccountsResult);
            })
            .finally(() => {
                this.isLoading = false;
            })
            .catch(error => {
                console.error('Error rejecting records:', error);
                this.showToast('Error', 'Error rejecting records', 'error');
            });
    }

    showToast(title, message, variant) {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}