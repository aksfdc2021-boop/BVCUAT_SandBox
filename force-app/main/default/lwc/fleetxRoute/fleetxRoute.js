import { LightningElement,api,track } from 'lwc';
import getAddresses from "@salesforce/apex/FleetXAddressHelper.getAddresses";
// "@salesforce/apex/FleetXAddressHelper.getAddresses";
export default class FleetxRoute extends LightningElement {
@track RouteName;
@track acList = [];
connectedCallback()
{
    
}
changeName(event)
{
    this.RouteName = event.detail.value;
    console.log('Name :'+this.RouteName);
    getAddresses({
        sText:this.RouteName
    }).then(result=>
    {
        console.log('Got Result');
        for(i=0;i<result.lenght;i++)
        {
                console.log('id=' + result[i].Id);
                console.log('id=' + result[i].Name);
                console.log('id=' + result[i].Name);
                this.acList = [...this.acList ,{value: result[i].Id , label: result[i].Name}]; 
        }
    }).catch(error=>{
        console.log('Got Errors');
    })

}
saveRecord(event)
{
    console.log('Inside Save record');
}
}