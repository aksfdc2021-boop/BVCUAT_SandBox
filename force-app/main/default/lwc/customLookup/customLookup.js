import { LightningElement,track,api } from 'lwc';
import getCustomLookup from '@salesforce/apex/CustomLookupHelper.getCustomLookup';
export default class CustomLookup extends LightningElement 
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

@api parentFieldName;
@api parentFieldValue;

@api filterField1;
@api ffOneValue;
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

    console.log('parentFieldName :'+this.parentFieldName);
    console.log('parentFieldValue :'+this.parentFieldValue);

    console.log('showrequired :'+this.showrequired);
    console.log('1111111 userCity :'+this.userCity);
    console.log('Filter filterField :'+this.filterField);
    console.log('Filter filterField1 :'+this.filterField1);
    console.log('Obje flag :'+this.flag);
    console.log('29====REQUIRED :'+this.req);
    console.log('2222222 111111111 defaultValue :'+this.defaultValue);
    this.disSearch=false;    

    if(this.flag==true)
    {
        this.searchTerm = ''; 
    }
    if(this.defaultValue!=null)
    {
        console.log('2222222 defaultValue :'+this.defaultValue);
        this.searchTerm = this.defaultValue;
        // this.getRecordsList();

    }
    if(this.objectSearch=='Driver')
    {
        this.show=true;
    }
    if(this.objectSearch=='Search Route')
    {
            this.show=true;
    }    
    if(this.objectSearch=='Escorter')
    {
            this.show=true;
    } 
    if(this.objectSearch=='Gunmen')
    {
            this.show=true;
    }            
    if(this.showrequired=='false')
    {        
        this.show=false;
    }     
    // this.getRecordsList();
}

getRecordsList()
{
    console.log('67 ndide getRecordsList');
    console.log('68 this.ffOneValue:'+this.ffOneValue);
    let filterList=[];
    switch(this.ffOneValue)    
    {
        case 'Escorter':
        filterList.push('Executive');
        filterList.push('Escorter');
        filterList.push('Custodian'); 
        filterList.push('Senior Executive');         
        filterList.push('Field Executive'); 
        break;
        case 'Gunman':
            filterList.push('Gunman');
            filterList.push('Security Guard');
            break;
        case 'Loader':
            filterList.push('Loader');
            filterList.push('Helper');
            break;
    }
    console.log('77 FInal filterList :'+filterList); 

    if(this.objName!=null)
    {
        getCustomLookup({
            ObjName:this.objName,
            FilterField:this.filterField,
            searchText: this.searchTerm,
            FilterField1:this.filterField1,
            searchValue1:this.ffOneValue,
            userCity:this.userCity,
            filterList:filterList,
            parentFieldName : this.parentFieldName,
            parentFieldValue : this.parentFieldValue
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
    handleInputChange(event) {
        console.log('00 Inside handleInputChange');
        this.searchTerm = event.target.value;        
        console.log('11 Inside this.searchTerm :'+this.searchTerm);
        if(this.searchTerm=='')
        {
            console.log('77 OK');
                const selectEvent = new CustomEvent('sendnull', {
                    detail: { val:'null',searchtext:this.objectSearch}
                });
                this.dispatchEvent(selectEvent); 
        }
        //   yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy
        clearTimeout(this.timeout);
        if (this.searchTerm.length >= 2) {
            this.getRecordsList();/*
            console.log('1 Inside this.searchTerm :'+this.searchTerm);
            this.timeout = setTimeout(() => {
                console.log('2 Inside this.searchTerm :'+this.searchTerm);
                this.getRecordsList();
                
                //this.performSearch(this.searchTerm);
            }, 300);*/
        } else {
            this.searchResults = [];
            this.isDropdownOpen = false;
        }
        if(this.searchTerm!=null)
        {
            console.log('null'); 
            this.searchResults = [];
            //this.getRecordsList();           
        } 
    }


    handleInputFocus() {
        if (this.searchResults.length > 0) {
            this.isDropdownOpen = true;
        }
    }

    handleInputBlur() {
        // Delay to allow click event to register
        setTimeout(() => {
            this.isDropdownOpen = false;
        }, 200);
    }
/*
    performSearch(searchTerm) {
        // Replace with your actual search logic, such as calling an Apex method
        // Simulating search results for the example
        console.log('33 performSearch :'+this.searchTerm);
        if(this.searchTerm!=null)
        {
            console.log('not null');            
        }
        if(this.searchTerm!='')
        {
            console.log('not Empty');            
        }        
        this.getRecordsList();
        for(var x=0;x<this.searchResults.length;x++)
        {
            console.log('Value :'+this.searchResults[x].val);
        }
        this.isDropdownOpen = this.searchResults.length > 0;
    }
*/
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
            detail: { rec : selectedItem,labelname:this.fieldLabel,obj : this.objName}
        });
        this.dispatchEvent(selectEvent);  
             
    }
    
}