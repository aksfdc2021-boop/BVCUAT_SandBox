import { LightningElement,track,api,wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import getPeopleList from '@salesforce/apex/ContactShipperHelper.getPeopleList';
import updatePickup from '@salesforce/apex/ContactShipperHelper.updatePickup';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
export default class ShipperPeopleContact extends NavigationMixin(LightningElement) {
    @api p2;
 @api recordId;
 @api idd;
 @track peopleList;
 draftValues=[];
 @track rows=[];
 @track selectedContactId;
 @track selectedEmail;
 @track primaryColor='blue';
 columns1 = [
        { label: 'Full Name', fieldName: 'Name', type: 'text' },
        { label: 'Email', fieldName: 'Email', type: 'text' },
        { label: 'Active Status', fieldName: 'Active_status__c', type: 'boolean' }
    ];


getPeople()
{
if(this.recordId!=null)
    {
        this.idd=this.recordId;
    }
            getPeopleList({pickupId :this.idd}).then(res=>{
            if(res!=null)
            {
                this.rows=[];
                    this.peopleList=res;
                    console.log('People 1 Name :'+this.peopleList.Name);
                    console.log('People 1 Active_status__c :'+this.peopleList.Active_status__c);
                    console.log('People 1 Active_status__c :'+res[0].Active_status__c);
                    for(var x=0;x<res.length;x++)
                    {
                        console.log('People 1 Name :'+res[x].Name);
                        console.log('People 1 Email :'+res[x].Email);
                        console.log('People 1 Active Status :'+res[x].Active_status__c);
                        var setValue = false;
                        
                        setValue = res[x].Active_status__c==true?false:true;   
                        if(setValue!=true)
                        {
                            this.rows.push({
                                key:res[x].Id,
                                Name:res[x].Name,
                                Email:res[x].Email,
                                ActiveStatus:res[x].Active_status__c,
                                isSelected:false,
                                radiodisbled : setValue
                            })
                        }                     

                    }

                    for(var x=0;x<res.length;x++)
                    {
                        console.log('People 1 Name :'+res[x].Name);
                        console.log('People 1 Email :'+res[x].Email);
                        console.log('People 1 Active Status :'+res[x].Active_status__c);
                        var setValue = false;
                        
                        setValue = res[x].Active_status__c==true?false:true;  
                        if(setValue==true)
                        {
                            this.rows.push({
                                key:res[x].Id,
                                Name:res[x].Name,
                                Email:res[x].Email,
                                ActiveStatus:res[x].Active_status__c,
                                isSelected:false,
                                radiodisbled : setValue
                            })
                        }                      

                    }


            }
            
        }).catch(err=>{
                console.log('inside connected callback error');
        });
}
connectedCallback() 
{
    console.log('inside ContactShipper component FInal Checkup 12');
    this.getPeople();       
}
changePeopleSelect(event)
{
        const checked = event.target.checked;
        // Perform any necessary actions based on the checkbox change
        console.log('Checked:', checked);

    const rowId = event.target.dataset.id;
    console.log('Slected Id :'+rowId);  
    console.log('Value :'+event.detail.value);
           this.selectedContactId = '';
           this.selectedEmail = '';      
    for(var i=0;i<this.rows.length;i++)
    {
        console.log('Id :'+this.rows[i].key);
        console.log('Name :'+this.rows[i].Name);
        if(this.rows[i].key == rowId)
        {
           this.rows[i].isSelected=true; 
           this.selectedContactId = rowId;
           this.selectedEmail = this.rows[i].Email;
        }
        else
        {
           this.rows[i].isSelected=false;  
        }
    }

    /*
    const clickedRow = this.rows[rowId];
    console.log('11 clickedRow isSelected:'+clickedRow.isSelected);
    clickedRow.isSelected = true;
    console.log('22 clickedRow isSelected:'+clickedRow.isSelected);
    */
}

selectContact(event)
{
    console.log('Save Function');
console.log('selectedContactId :'+this.selectedContactId);
console.log('selectedEmail :'+this.selectedEmail);
    if(this.selectedEmail!=null && this.selectedContactId!=null)
    {
        updatePickup({
            pickupId :this.idd,
            ContactId:this.selectedContactId,
            email:this.selectedEmail
            }).then(res=>{
                if(res=='ok')
                {
                        const event = new ShowToastEvent({
                            title: 'Success',
                            message: 'Contact  Updated Successfully',
                            variant: 'success'
                        });
                        this.dispatchEvent(event);
                        this[NavigationMixin.Navigate]({
                            type: 'standard__recordPage',
                            attributes: {
                                recordId: this.idd,
                                actionName: 'view'
                            }
                        });
                }
                else{
                     const event = new ShowToastEvent({
                            title: 'error',
                            message: 'Error while Updating Contact',
                            variant: 'error'
                        });
                        this.dispatchEvent(event);
                }
                
            }).catch(err=>{
                    console.log('inside connected callback error');
            });
    }

}
}