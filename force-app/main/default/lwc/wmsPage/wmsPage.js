import { LightningElement,track } from 'lwc';
export default class WmsPage extends LightningElement {

@track showPurchage=true;
@track showInventory=true;
@track showSalesOrder=true;

    stages = [
        { id: 1, label: 'Purchaging', style: 'background-color: #A67C52;' },
        { id: 2, label: 'Inventory', style: 'background-color: #2C66B8;' },
        { id: 3, label: 'Sales Order', style: 'background-color: #2E8B57;' }
    ];
openPurchaging(event)
{
    const selectedoption = event.currentTarget.dataset.id;
    console.log('Clicked selectedoption', selectedoption);
    switch(selectedoption)
    {
        case 'Purchaging' : this.showWindows(true,false,false); break;
        case 'Inventory' : this.showWindows(false,true,false); break;
        case 'Sales Order' : this.showWindows(false,false,true); break;

    }
}
showWindows(showPurchage,showInventory,showSalesOrder)
{
    this.showPurchage = showPurchage;
    this.showInventory = showInventory;
    this.showSalesOrder = showSalesOrder;  
}
    activeSections = ['A', 'C'];
    activeSectionsMessage = '';

    handleSectionToggle(event) {
        const openSections = event.detail.openSections;

        if (openSections.length === 0) {
            this.activeSectionsMessage = 'All sections are closed';
        } else {
            this.activeSectionsMessage =
                'Open sections: ' + openSections.join(', ');
        }
    }
}