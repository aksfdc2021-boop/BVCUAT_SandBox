import { LightningElement, track } from 'lwc';
import getProducts from '@salesforce/apex/WMSProductController.getProducts';
import getTotalProductCount from '@salesforce/apex/WMSProductController.getTotalProductCount';

const PAGE_SIZE = 100;

export default class WmsProductTable extends LightningElement {
    @track searchKey = '';
    @track hubSearchKey = '';
    @track productList = [];
    @track error;
    @track currentPage = 1;
    @track totalRecords = 0;
    lastRecordId = null;

    connectedCallback() {
        this.loadProductCount();
        this.fetchProducts(true);
    }

    loadProductCount() {
        getTotalProductCount({ 
            searchFilter: this.searchKey,
            hubFilter: this.hubSearchKey
        })
        .then(count => {
            this.totalRecords = count;
        })
        .catch(error => {
            console.error('Error fetching product count:', error);
            this.error = error;
        });
    }

    fetchProducts(isFirstPage) {
        let lastId = isFirstPage ? null : this.lastRecordId;

        getProducts({ 
            searchFilter: this.searchKey, 
            hubFilter: this.hubSearchKey, 
            lastRecordId: lastId, 
            pageSize: PAGE_SIZE 
        })
        .then(data => {
            this.productList = data.map(product => ({
                id: product.Id,
                name: product.Name,
                hub: product.Hub__r ? product.Hub__r.Name : 'N/A',
                serialNumber: product.Serial_Number__c,
                batchNumber: product.Batch_Number__c,
                purchaseOrder: product.Purchase_Order__r ? product.Purchase_Order__r.Name : 'N/A',
                salesOrder: product.Sales_Order__r ? product.Sales_Order__r.Name : 'N/A'
            }));

            if (this.productList.length > 0) {
                this.lastRecordId = this.productList[this.productList.length - 1].id;
            }

            this.error = undefined;
        })
        .catch(error => {
            console.error('Error fetching WMS Products:', error);
            this.error = error;
            this.productList = [];
        });
    }

    handleSearch(event) {
        this.searchKey = event.target.value.toLowerCase();
        this.currentPage = 1;
        this.lastRecordId = null;
        this.fetchProducts(true);
        this.loadProductCount();
    }

    handleHubSearch(event) {
        this.hubSearchKey = event.target.value.toLowerCase();
        this.currentPage = 1;
        this.lastRecordId = null;
        this.fetchProducts(true);
        this.loadProductCount();
    }

    handleNextPage() {
        if (this.productList.length > 0) {
            this.currentPage++;
            this.fetchProducts(false);
        }
    }

    handlePrevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.lastRecordId = null;
            this.fetchProducts(true);
        }
    }

    get isPrevDisabled() {
        return this.currentPage === 1;
    }

    get isNextDisabled() {
        return this.productList.length < PAGE_SIZE;
    }

    columns = [
        { label: 'Product Name', fieldName: 'name', type: 'text' },
        { label: 'Hub', fieldName: 'hub', type: 'text' },
        { label: 'Serial Number', fieldName: 'serialNumber', type: 'text' },
        { label: 'Batch Number', fieldName: 'batchNumber', type: 'text' },
        { label: 'Purchase Order', fieldName: 'purchaseOrder', type: 'text' },
        { label: 'Sales Order', fieldName: 'salesOrder', type: 'text' }
    ];
}