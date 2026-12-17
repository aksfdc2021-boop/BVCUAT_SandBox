import { LightningElement,api,wire} from 'lwc';
import fetchLookupData from '@salesforce/apex/TmsCustomLWCLookupVehicleController.fetchLookupData';

const DELAY = 300; 

export default class TmsCustomLWCLookupVehicle extends LightningElement {
    @api placeholder = 'search here...'; 
    @api iconName = 'standard:account';
    @api sObjectApiName = 'Transport__c';
    @api defaultRecordId = '';

    lstResult = []; 
    hasRecords = true; 
    searchKey=''; 
    isSearchLoading = false; 
    delayTimeout;
    selectedRecord = {}; 
    isSelectedRec = false;
    @api defaultValue;
connectedCallback() {
    console.log('21 defaultValue :'+this.defaultValue);
    if(this.defaultValue!=null && this.defaultValue!='')
    {
        this.searchKey = this.defaultValue;
    }
}

    @wire(fetchLookupData, { searchKey: '$searchKey' , sObjectApiName : '$sObjectApiName' })
     searchResult(value) {
        console.log('30 defaultValue :'+this.defaultValue);
        const { data, error } = value; 
        console.log('to check data : ',data);
        this.isSearchLoading = false;
        if (data) {
             this.hasRecords = data.length == 0 ? false : true; 
             this.lstResult = JSON.parse(JSON.stringify(data)); 
         }
        else if (error) {
            console.log('(error---> ' + JSON.stringify(error));
         }
    };
       
    handleKeyChange(event) {
        this.isSearchLoading = true;
        window.clearTimeout(this.delayTimeout);
        const searchKey = event.target.value;
        this.delayTimeout = setTimeout(() => {
        this.searchKey = searchKey;
        }, DELAY);
    }

    toggleResult(event){
        const lookupInputContainer = this.template.querySelector('.lookupInputContainer');
        const clsList = lookupInputContainer.classList;
        const whichEvent = event.target.getAttribute('data-source');
        switch(whichEvent) {
            case 'searchInputField':
                clsList.add('slds-is-open');
               break;
            case 'lookupContainer':
                clsList.remove('slds-is-open');    
            break;                    
           }
    }

   handleRemove(){
    this.searchKey = '';    
    this.selectedRecord = {};
    this.lookupUpdatehandler(this.selectedRecord); 
    
    const searchBoxWrapper = this.template.querySelector('.searchBoxWrapper');
     searchBoxWrapper.classList.remove('slds-hide');
     searchBoxWrapper.classList.add('slds-show');

     const pillDiv = this.template.querySelector('.pillDiv');
     pillDiv.classList.remove('slds-show');
     pillDiv.classList.add('slds-hide');
  }

handelSelectedRecord(event){   
    this.isSelectedRec = true;
     var objId = event.target.getAttribute('data-recid'); 
     this.selectedRecord = this.lstResult.find(data => data.Id === objId);
     this.lookupUpdatehandler(this.selectedRecord); 
     this.handelSelectRecordHelper(); 
}


handelSelectRecordHelper(){
    this.template.querySelector('.lookupInputContainer').classList.remove('slds-is-open');

     const searchBoxWrapper = this.template.querySelector('.searchBoxWrapper');
     searchBoxWrapper.classList.remove('slds-show');
     searchBoxWrapper.classList.add('slds-hide');

     const pillDiv = this.template.querySelector('.pillDiv');
     pillDiv.classList.remove('slds-hide');
     pillDiv.classList.add('slds-show');     
}

lookupUpdatehandler(value){    
    const oEvent = new CustomEvent('lookupupdate',
    {
        'detail': {selectedRecord: value}
    }
);
this.dispatchEvent(oEvent);
}


}