import { LightningElement, track, wire } from 'lwc';
import getData from '@salesforce/apex/ConsumptionDashboardController.getData';
import createTasks from '@salesforce/apex/ConsumptionDashboardController.createTasks';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

export default class ConsumptionDashboard extends LightningElement {

    @track data = [];
    @track kpis = {};

    searchKey = '';
    category = '';

    selectedRows = [];
    wiredResult;

    sortedBy;
    sortedDirection = 'asc';

    categoryOptions = [
        { label: 'All', value: '' },
        { label: 'Excess', value: 'Excess' },
        { label: 'Above 90%', value: 'Above 90%' },
        { label: 'Medium', value: 'Medium' },
        { label: 'Low', value: 'Low' }
    ];

    // ✅ UPDATED COLUMNS
    columns = [
        { label: 'Customer Name', fieldName: 'name', sortable: true },
        { label: 'Owner', fieldName: 'ownerName' },
        { label: 'Consumption %', fieldName: 'consumption', type: 'number', sortable: true },
        { label: 'Category', fieldName: 'category' },

        // ✅ NEW FIELDS
        { label: 'Task Status', fieldName: 'taskStatus' },
        { label: 'Task Subject', fieldName: 'taskSubject' },
        { label: 'Due Date', fieldName: 'taskDueDate', type: 'date' },
        { label: 'Task State', fieldName: 'taskActualStatus' },

        {
            type: 'button',
            typeAttributes: {
                label: 'Create Task',
                name: 'create_task',
                variant: 'brand',
                disabled: { fieldName: 'isTaskOpen' } // 🔥 key logic
            }
        }
    ];

    @wire(getData, { searchKey: '$searchKey', categoryFilter: '$category' })
    wiredData(result) {
        this.wiredResult = result;

        if (result.data) {
            this.data = result.data.records;

            this.kpis = {
                total: result.data.total,
                excess: result.data.excess,
                above90: result.data.above90,
                medium: result.data.medium,
                low: result.data.low
            };
        } else if (result.error) {
            this.showToast('Error', result.error.body.message, 'error');
        }
    }

    handleSearch(event) {
        this.searchKey = event.target.value;
    }

    handleCategory(event) {
        this.category = event.detail.value;
    }

    handleSelection(event) {
        this.selectedRows = event.detail.selectedRows;
    }

    handleRowAction(event) {
        const row = event.detail.row;

        // ✅ extra safety (UI level)
        if (row.isTaskOpen) {
            this.showToast('Info', 'Task already exists for this customer', 'info');
            return;
        }

        this.createTaskRecords([row.id]);
    }

    handleBulkTask() {
        if (!this.selectedRows.length) {
            this.showToast('Error', 'Select at least one record', 'error');
            return;
        }

        // ✅ filter only those needing task
        const ids = this.selectedRows
            .filter(r => !r.isTaskOpen)
            .map(r => r.id);

        if (!ids.length) {
            this.showToast('Info', 'All selected records already have open tasks', 'info');
            return;
        }

        this.createTaskRecords(ids);
    }

    createTaskRecords(accountIds) {
        createTasks({ accountIds })
            .then(() => {
                this.showToast('Success', 'Tasks created successfully', 'success');
                return refreshApex(this.wiredResult);
            })
            .catch(error => {
                this.showToast('Error', error.body.message, 'error');
            });
    }

    handleSort(event) {
        const { fieldName, sortDirection } = event.detail;

        let sortedData = [...this.data];

        sortedData.sort((a, b) => {
            let v1 = a[fieldName] || '';
            let v2 = b[fieldName] || '';

            return sortDirection === 'asc'
                ? v1 > v2 ? 1 : -1
                : v1 < v2 ? 1 : -1;
        });

        this.data = sortedData;
        this.sortedBy = fieldName;
        this.sortedDirection = sortDirection;
    }

    get isBulkDisabled() {
        return !this.selectedRows || this.selectedRows.length === 0;
    }

    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({ title, message, variant })
        );
    }
}