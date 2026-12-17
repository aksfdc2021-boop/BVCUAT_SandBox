import { LightningElement, wire, track } from 'lwc';
import getProducts from '@salesforce/apex/ProductMasterController.getProducts';
import getCategoryPicklistValues from '@salesforce/apex/ProductMasterController.getCategoryPicklistValues';

export default class ProductMaster extends LightningElement {
    @track products = [];
    @track categoryOptions = [];
    @track hubOptions = [];
    @track customerOptions = [];
    @track selectedCategory = '';
    @track selectedHub = '';
    @track selectedCustomer = '';
    wiredProducts;

    columns = [
        { label: 'Product Name', fieldName: 'Name' },
        { label: 'Category', fieldName: 'Category__c' },
        { label: 'Description', fieldName: 'Description__c' },
        { label: 'Hub', fieldName: 'HubName' },
        { label: 'Available Stock', fieldName: 'Available_Stock__c' },
        { label: 'Total Reserved Stock', fieldName: 'Total_Reserved_Stock__c' },
        { label: 'Customer', fieldName: 'CustomerName' } // Added Customer column
    ];

    @wire(getProducts)
    wiredGetProducts(result) {
        this.wiredProducts = result;
        if (result.data) {
            this.products = result.data.map(prod => ({
                ...prod,
                HubName: prod.Hub__r ? prod.Hub__r.Name : '',
                CustomerName: prod.Customer__r ? prod.Customer__r.Name : ''
            }));
            this.populateHubOptions();
            this.populateCustomerOptions();
        } else if (result.error) {
            console.error('Error fetching products:', result.error);
        }
    }

    @wire(getCategoryPicklistValues)
    wiredCategoryValues({ error, data }) {
        if (data) {
            this.categoryOptions = data.map(category => ({ label: category, value: category }));
            this.categoryOptions.unshift({ label: 'All', value: '' });
        } else if (error) {
            console.error('Error fetching category picklist values:', error);
        }
    }

    populateHubOptions() {
        const uniqueHubs = [...new Set(this.products.map(prod => prod.HubName))].filter(hub => hub);
        this.hubOptions = [{ label: 'All', value: '' }, ...uniqueHubs.map(hub => ({ label: hub, value: hub }))];
    }

    populateCustomerOptions() {
        const uniqueCustomers = [...new Set(this.products.map(prod => prod.CustomerName))].filter(cust => cust);
        this.customerOptions = [{ label: 'All', value: '' }, ...uniqueCustomers.map(cust => ({ label: cust, value: cust }))];
    }

    handleCategoryChange(event) {
        this.selectedCategory = event.target.value;
    }

    handleHubChange(event) {
        this.selectedHub = event.target.value;
    }

    handleCustomerChange(event) {
        this.selectedCustomer = event.target.value;
    }

    get filteredProducts() {
        return this.products.filter(prod =>
            (this.selectedCategory ? prod.Category__c === this.selectedCategory : true) &&
            (this.selectedHub ? prod.HubName === this.selectedHub : true) &&
            (this.selectedCustomer ? prod.CustomerName === this.selectedCustomer : true)
        );
    }

    get totalCount() {
        return this.filteredProducts.length;
    }
}