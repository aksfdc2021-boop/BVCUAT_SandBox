import { LightningElement,track,api } from 'lwc';
import getCustomLookup from '@salesforce/apex/CustomLookupSBHelper.getCustomLookup';
export default class CustomLookupSB extends LightningElement 
{
 @api userCity;
 @track searchTerm = '';
 @api objName;
 @api filterField;
@track searchResults = [];
@track isDropdownOpen = false;
@track searchText;
@api objectSearch;
@api flag;
@api parentId;
@api parentFiledApi;
@api filterField1;
@api filterField1Value;
@api fieldLabel;
@api level;
@api req;
@track show=false;
@api showrequired;
@api defaultValue;
@api disSearch;
@api
    refreshData() {
        console.log('200000000000 level'+this.level);
       // this.searchTerm = ''; 
        this.disSearch=true;
    }
connectedCallback() {
    console.log('Obje Name :'+this.objName);
    console.log('showrequired :'+this.showrequired);
    console.log('Filter filterField :'+this.filterField);
    console.log('Filter filterField1 :'+this.filterField1);
    console.log('Filter filterField1Value :'+this.filterField1Value);
    console.log('2222222 111111111 defaultValue :'+this.defaultValue);
    console.log('2222222 111111111 parentId :'+this.parentId);
    console.log('2222222 111111111 parentFiledApi :'+this.parentFiledApi);
    this.disSearch=false;    
    if(this.flag==true)
    {
        this.searchTerm = ''; 
    }
    if(this.defaultValue!=null)
    {
        console.log('2222222 defaultValue :'+this.defaultValue);
        this.searchTerm = this.defaultValue;
    }
    this.show =  this.showrequired=='false'?false:true;          
}

getRecordsList()
{
    console.log('67 ndide getRecordsList');
    if(this.objName!=null && this.searchTerm.length>=5)
    {
        getCustomLookup({
            ObjName:this.objName,
            FilterField:this.filterField,
            searchText: this.searchTerm,
            parentId : this.parentId,
            Parentaction : 'exclude',
            parentFiledApi : this.parentFiledApi
        }).then(res=>{
            console.log('got Result :'+res);
            var retObj = JSON.parse(res);
            this.searchResults = retObj;
            this.isDropdownOpen = this.searchResults.length > 0;

        }).catch(err=>{
            console.log('got error :'+err);
        })
    }

}
    timeout;
handleInputChange(event) 
{
        console.log('00 Inside handleInputChange');
        this.searchTerm = event.target.value;        
        console.log('11 Inside this.searchTerm :'+this.searchTerm);
        if(this.searchTerm=='' || this.searchTerm==null || this.searchTerm.length < 5)
        {
            console.log('77 OK');
            this.searchResults = []; 
            const selectEvent = new CustomEvent('select', {
            detail: { rec : ''}
        });
        this.dispatchEvent(selectEvent); 
        }
        clearTimeout(this.timeout);
        if (this.searchTerm.length >= 2) {
            this.getRecordsList();
        } else {
            this.searchResults = [];
            this.isDropdownOpen = false;
        }
}
handleInputFocus()
{
        if (this.searchResults.length > 0) {
            this.isDropdownOpen = true;
        }
}
handleInputBlur() 
{
        // Delay to allow click event to register
        setTimeout(() => {
            this.isDropdownOpen = false;
        }, 200);
}
@api clearValue()
{
    console.log('115 Child Method clearValue');
    this.searchTerm =null;
    console.log('117 searchTerm :'+this.searchTerm);
}
@api clearValue1()
{
    console.log('115 Child Method clearValue');
    this.searchTerm =null;
    console.log('117 searchTerm :'+this.searchTerm);
}
@api clearValue2()
{
    console.log('115 Child Method clearValue');
    this.searchTerm =null;
    console.log('117 searchTerm :'+this.searchTerm);
}
handleSelect(event) {       
        const selectedId = event.currentTarget.dataset.id;
        console.log('112 selectedId :'+selectedId);
        const selectedItem = this.searchResults.find(result => result.text === selectedId);
        console.log('114 selectedItem :'+selectedItem);
        console.log('115 selectedItem :'+selectedItem.val);
        // Handle the selection logic, such as dispatching an event to the parent component   
        this.isDropdownOpen = false;
        this.searchTerm = selectedItem.val;
        this.searchResults = [];
        const selectEvent = new CustomEvent('select', {
            detail: { rec : selectedItem}
        });        
        this.dispatchEvent(selectEvent);              
    }   
}