import { LightningElement,api,track } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';

import getCustomerChilds from '@salesforce/apex/VaultShipment.getCustomerChilds';
import saveVShipment from '@salesforce/apex/VaultShipment.saveVShipment';
export default class VaultShipmentLWC extends NavigationMixin(LightningElement)
{
    @track value = 'Existing Customer';
    @track showNewCustomer = false;
    @track showExbition =true;
    isMobile = false;
    @track getStyles;
    @track newcustomer;
    @track show1=false;
    @track showRecordPage=true;
    @track VshipmentRecId;


	@track customerId;
    @track IsExhibition=true;
    @track BillingAccount;
    @track BillingAddress;
    @track ExhibitionName;
    @track ExhibitionCode;
    @track Vault;
    @track AuthorisedPersonName;
	@track ShippingAccount;
	@track StallDetails;
	@track AuthorisedPersonIDDetails;	
    @track NetWeight;
    @track GrossWeight;
    @track ProductValue;
    @track NumberROfPackages;
    @track PaymentType;
    @track isHub=false;
    @track Hub;
    @track ProductDescription;

    handleCheckboxChange(event) {
        const isChecked = event.target.checked;
        console.log('Checkbox is now:', isChecked);
        this.showExbition = !isChecked;
        this.IsExhibition = !isChecked;  
        this.isHub= isChecked; 
        this.clearExhibitionValues(isChecked);    
    }
clearExhibitionValues(token)
{
    if(token==false)
    {
        this.ExhibitionName=null;
        this.ExhibitionCode=null;
    }
    else
    {
        this.Hub=null;
    }
}
changeFieldValue(event)
{
    console.log('inside Change Field Function');

    const field = event.target;
    const fieldName = field.fieldName;
    const fieldValue = field.value;
    console.log('fieldName :'+fieldName);
    console.log('fieldValue :'+fieldValue);
    switch(fieldName)
    {
        case 'Customer__c' :  this.customerId = fieldValue; this.getChilds(fieldValue); break;
       // case 'Shipping_Account__c' :this.ShippingAccount = fieldValue; break;
       // case 'Stall_Details_Shipping_Address__c' : this.StallDetails = fieldValue; break;
        case 'Exhibition_Name__c' : this.ExhibitionName = fieldValue; break;
        case 'Exhibition_Code__c' : this.ExhibitionCode = fieldValue; break;
        case 'Product_Description__c' : this.ProductDescription = fieldValue; break;
        case 'Hub__c' : this.Hub = fieldValue; break;
        case 'Vault__c' : this.Vault = fieldValue; break;
        case 'Authorised_Person_Name__c' : this.AuthorisedPersonName = fieldValue; break;
        case 'Authorised_Person_ID_Details__c' : this.AuthorisedPersonIDDetails = fieldValue; break;
        case 'Net_Weight_in_Kgs__c' : this.NetWeight = fieldValue; break;
        case 'Gross_Weight_Kgs__c' : this.GrossWeight = fieldValue; break;
        case 'Product_Value__c' : this.ProductValue = fieldValue; break;
        case 'Number_of_Packages__c' : this.NumberROfPackages = fieldValue; break;
        case 'Payment_Type__c' : this.PaymentType = fieldValue; break;

    }
    console.log('86 this.Vault :'+this.Vault);
}
saveShipment()
{
    console.log('inside Save');
    console.log('90 this.Vault :'+this.Vault);
    let vaildation=true;
    let messageToast='Please fill the Fields and Save Missing Fields ';
    console.log('11 vaildation :'+vaildation);
    console.log('22 messageToast :'+messageToast);
    if(this.customerId==null || this.customerId=='')
    {
        vaildation=false;
        messageToast+=' Customer,';
    }

    if(this.ShippingAccount==null || this.ShippingAccount=='')
    {
        vaildation=false;
        messageToast+=' Shipping Account,';
    }

    if(this.StallDetails==null || this.StallDetails=='')
    {
        vaildation=false;
        messageToast+=' Shipping Address ,';
    }        
    console.log('33 messageToast :'+messageToast);
    if(this.show1==true && (this.BillingAccount==''||this. BillingAccount==null))
    {
        vaildation=false;
        messageToast+=' Billing Account,';
    }
    console.log('44 messageToast :'+messageToast);
    if(this.show1==true && (this.BillingAddress==''||this. BillingAddress==null))
    {
        vaildation=false;
        messageToast+=' Billing Address,';
    }
    console.log('vaildation :'+vaildation);
    console.log('messageToast :'+messageToast);
    if(vaildation)
    {
        let vaultShipData = {
            customerId : this.customerId ,
            IsExhibition : this.IsExhibition,
            BillingAccount: this.BillingAccount,
            BillingAddress: this.BillingAddress,
            ExhibitionName: this.ExhibitionName,
            ExhibitionCode: this.ExhibitionCode,
            Vault: this.Vault,
            AuthorisedPersonName: this.AuthorisedPersonName,
            ShippingAccount: this.ShippingAccount,
            StallDetails: this.StallDetails,
            AuthorisedPersonIDDetails : this.AuthorisedPersonIDDetails,
            NetWeight: this.NetWeight,
            GrossWeight : this.GrossWeight,
            ProductValue : this.ProductValue,
            NumberROfPackages : this.NumberROfPackages,
            PaymentType    : this.PaymentType,
            isHub : this.isHub,
            Hub : this.Hub,
            ProductDescription: this.ProductDescription
        };
        console.log('inside Save vaultShipData :'+JSON.stringify(vaultShipData));
        saveVShipment({
            vaultShipData : JSON.stringify(vaultShipData) 
        }).then(res=>{
            console.log('result :'+JSON.stringify(res));
            let keyValue;
            let resultString;
            if (res.hasOwnProperty('success')) {
                const value = res['success'];
                console.log('value :'+value);
                this.VshipmentRecId = value;
                this.displayToast('Success','Vault Shipment Created Successfully ','success');
                this.handleUploadFinished();
            }
            if (res.hasOwnProperty('error')) {
                const Erroevalue = res['error'];
                console.log('Erroevalue :'+Erroevalue);
                this.displayToast('error',Erroevalue,'error');
            }        
        }).catch(err=>{

        });
    }
    else
    {
        this.displayToast('error',messageToast,'error');
    }

}
displayToast(title,msg,varient)
{
    const evt = new ShowToastEvent({
        title: title,
        message: msg ,
        variant: varient
    });
    this.dispatchEvent(evt);
}

getChilds(acountId)
{
    if(acountId!=null && acountId!='')
    {
        getCustomerChilds({
            accountRecId : this.customerId
        }).then(res=>{
            this.show1 =res;
        }).catch(err=>{

        });
    }
    else
    {
       this.show = false; 
       this.BillingAccount =null;
       this.BillingAddress = null;
    }

}
getlookupValue(event)
{
    console.log('inside getlookupValue');
    let res = event.detail;
    console.log('42 res :'+JSON.stringify(res));
    console.log('42 res :'+res.obj);
    console.log('42 val :'+res.rec.val);
    console.log('42 text :'+res.rec.text);
    if(res.obj=='Account')
    {
        this.BillingAccount = res.rec.text;
    }
    if(res.obj=='AddressBook__c')
    {
        this.BillingAddress=res.rec.text;
    }  
    if(res.obj=='BVC_Vault_Master__c')
    {
        this.Vault = res.rec.text;
    }      
    console.log('214 this.Vault :'+this.Vault);
}
clearBillingAccount()
{
    this.BillingAccount=null;
    this.BillingAddress=null;
}

clearShippingAccount()
{
    this.ShippingAccount=null;
    this.StallDetails=null;
}
getfilterLookup(event)
{
    console.log(' 212inside getlookupValue');
    let res = event.detail;
    console.log('212 res :'+JSON.stringify(res));
    console.log('212 res :'+res.obj);
    console.log('212 val :'+res.rec.val);
    console.log('212 text :'+res.rec.text);
    if(res.obj=='Account')
    {
        this.ShippingAccount = res.rec.text;
    }
    if(res.obj=='AddressBook__c')
    {
        this.StallDetails=res.rec.text; 
    }    
} 

getRecord(event)
{
    console.log('test');
    let res = event.detail;
    console.log('212 res :'+JSON.stringify(res));
    if(res!=null)
    {
        console.log('212 Id :'+res.Id);
        console.log('212 Name :'+res.Name);
        console.log('212 Object :'+res.Object);
        switch(res.Object)
        {
            case 'Account' : this.ShippingAccount = res.Id; break;
            case 'AddressBook__c' : this.StallDetails = res.Id; break;
        }        
    }
    else
    {
        
    }


}
    handleChange(event) 
    {
        console.log('handleChange');
        this.value = event.detail.value;
        console.log('value :'+this.value);
        this.showNewCustomer = this.value == 'New Customer'?true:false;

    }
    handleUploadFinished() 
    {
      //  const recordId = event.detail.id;
        // Navigate to the record detail page
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.VshipmentRecId,
                objectApiName: 'Vault_Shipmet__c',
                actionName: 'view'
            }
        });
    }
    
    handleError(event) {
        const evt = new ShowToastEvent({
            title: 'Error',
            message: event.detail.message,
            variant: 'error'
        });
        this.dispatchEvent(evt);
    }
    connectedCallback() {
        this.isMobile = window.innerWidth < 768;
        console.log('111 isMobile :'+this.isMobile);
    } 
}