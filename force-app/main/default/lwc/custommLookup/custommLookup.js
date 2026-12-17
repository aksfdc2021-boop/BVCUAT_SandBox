import { LightningElement, api, track } from 'lwc';
import searchRecords from '@salesforce/apex/UniversalLookupController.searchRecords';
export default class CustommLookup extends LightningElement {

   @api objectApiName;
    @api searchField;
    @api label;
    @track searchTerm = '';
    @track records = [];
    @track selectedRecord = null;

connectedCallback() {
        this.objectApiName = this.objectApiName==null?'Account':this.objectApiName;
        this.searchField = this.searchField==null?'Name':this.searchField;
        this.label = this.label==null?'Lookup':this.label;
    
}
    handleInputChange(event) {
        console.log('handleInputChange');
        this.searchTerm = event.target.value;
        console.log('searchTerm :'+this.searchTerm);
        if (this.searchTerm.length > 1) {
            searchRecords({
                objectApiName: this.objectApiName,
                searchField: this.searchField,
                searchTerm: this.searchTerm,
                limitSize: 10
            }).then(result => {
                console.log('Result :'+JSON.stringify(result));
                this.records = result;
                this.show=true;
            }).catch(error => {
                console.error('Error:', error);
                this.records = [];
                this.show=false;
            });
        } else {
            this.records = [];
        }
        if(this.searchTerm==''||this.searchTerm==null)
        {
            this.passToParentnull(null);
            this.records = [];
        }
    }

    handleSelect(event) {
        const selectedId = event.currentTarget.dataset.id;
        const selectedName = event.currentTarget.dataset.name;
        this.selectedRecord = { Id: selectedId, Name: selectedName , Object : this.objectApiName };
        this.show=false;
        console.log('selectedId :'+selectedId);
        console.log('selectedName :'+selectedName);
        this.searchTerm = selectedName;
        console.log('1111');
        
        this.passToParent(this.selectedRecord);
        /*
        this.dispatchEvent(new CustomEvent('recordselect', {
            detail: this.selectedRecord
        }));   

        this.dispatchEvent(new CustomEvent('recordselect', {
        detail: this.selectedRecord
        }));     */  
        
    }
     passToParent(value) {
    const event = new CustomEvent('pass', {
    detail: value
    });
    this.dispatchEvent(event);
    }
    passToParentnull(value) {
    const event = new CustomEvent('sendnull', {
    detail: value
    });
    this.dispatchEvent(event);
    }    
}