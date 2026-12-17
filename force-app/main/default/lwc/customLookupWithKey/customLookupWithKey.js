import { LightningElement,track,api,wire  } from 'lwc';
import { gql, graphql } from 'lightning/uiGraphQLApi';

const QUERY = gql`
query searchUsers($searchKey: String!) {
  uiapi {
    query {
      User(
        where: {
          or: [
            { Name: { like: $searchKey } },
            { Employee_Code__c: { like: $searchKey } }
          ]
        }
        first: 40
      ) {
        edges {
          node {
            Id
            Name { value }
            Employee_Code__c { value }
          }
        }
      }
    }
  }
}`;

export default class CustomLookupWithKey extends LightningElement 
{
    @track variables = { searchKey: '%%' };

 @api userCity;
 @track searchTerm = '';

 @api objName;
 @api filterField;
 @api parentFieldName;
 @api parentFieldValue;
 @api mainObject;
 @api mainobjectfieldname;
@track searchResults = [];
@track isDropdownOpen = false;
@track searchText;
@api objectSearch;
@api flag;



@api filterField1;
@api ffOneValue;
@api fieldLabel;
@api level;
@api req;
@track show=false;
@api showrequired;
@api defaultValue;
@api disSearch;

@track calls = 0;

@track wrapperList = [];

    @wire(graphql, {
        query: QUERY,
        variables: '$variables'
    })
    wiredResult({data,res})
    {
        console.log('71 calls :'+this.calls);
        if (data) {
            const edges = data?.uiapi?.query?.User?.edges || [];

            this.wrapperList = edges.map(edge => {
                return {
                    objName: 'User',
                    text: edge.node.Id,
                    val: `${edge.node.Name?.value || ''}${edge.node.Employee_Code__c?.value ? ' - ' + edge.node.Employee_Code__c.value : ''}`

                };
            });  
        }
        console.log('80 wrapperList :'+JSON.stringify(this.wrapperList));
        if(this.calls>1)
        {
            this.searchResults = this.wrapperList;
            this.isDropdownOpen = this.searchResults.length > 0;
        }
        this.calls = this.calls + 1;
    }

connectedCallback() {
    console.log('33 Obje Name :'+this.objName);
    console.log('LookupFieldObjectName :'+this.mainObject);
    console.log('mainobjectfieldname :'+this.mainobjectfieldname);
    console.log('parentFieldName :'+this.parentFieldName);
    console.log('parentFieldValue :'+this.parentFieldValue);
    console.log('showrequired :'+this.showrequired);
    console.log('1111111 userCity :'+this.userCity);
    console.log('Filter filterField :'+this.filterField);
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

    }           
    if(this.showrequired=='false')
    {        
        this.show=false;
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
                this.variables = {
                searchKey: `%${this.searchTerm}%`
            };
        } else {
            this.searchResults = [];
            this.isDropdownOpen = false;
        }
        if(this.searchTerm!=null)
        {
            console.log('null'); 
            this.searchResults = [];         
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
    handleSelect(event) {
        
        const selectedId = event.currentTarget.dataset.id;
        console.log('112 selectedId :'+selectedId);
        const selectedItem = this.searchResults.find(result => result.text === selectedId);
        console.log('114 selectedItem :'+selectedItem);
        console.log('115 selectedItem Val:'+selectedItem.val);
        console.log('115 selectedItem text :'+selectedItem.text);
        // Handle the selection logic, such as dispatching an event to the parent component    
        this.isDropdownOpen = false;
        this.searchTerm = selectedItem.val;
        this.searchResults = [];
        const selectEvent = new CustomEvent('select', {
            detail: { userId : selectedItem,labelname:this.fieldLabel,obj : this.objName}
        });
        this.dispatchEvent(selectEvent);  
             
    }
    
}