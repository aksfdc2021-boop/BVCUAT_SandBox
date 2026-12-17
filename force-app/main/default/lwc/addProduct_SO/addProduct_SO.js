import { LightningElement,api,track } from 'lwc';
import getProductMasterList from "@salesforce/apex/SO_AddProductsHelper.getProductMasterList";
import saveProducts from "@salesforce/apex/SO_AddProductsHelper.saveProducts";
import validateSerial from "@salesforce/apex/SO_AddProductsHelper.validateSerial";
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
export default class AddProduct_SO extends NavigationMixin(LightningElement) 
{
    @track searchTerm = '';
    @track filteredProducts = [];
    @track selectedProducts = [];
    allProducts; 
    tempProducts;
    showMainWindow=true;
    nextDisable=true;
    Category = 'None';
    disableSearch=true;
    @api recordId;
    @track itemSerial = 0;
     @track selectedWmsProducts = [];
    serialSet = new Set();
    @track selectedPmId = null;

    columns = [
        { label: 'Product Master', fieldName: 'productMasterName' },
        { label: 'WMS Product', fieldName: 'Name' },
        { label: 'Serial Number', fieldName: 'SerialNumber' },
        {
            type: 'button',
            typeAttributes: {
                label: 'Remove',
                name: 'remove',
                variant: 'destructive'
            }
        }
    ];

    async handleSerialSearch(event) {
    const serial = event.target.value?.trim()?.toUpperCase();


    if (!serial) return;

    if (!this.selectedPmId) {
        this.showToast('Error', 'Please select Product Master first', 'error');
        event.target.value = '';
        return;
    }

    //  Duplicate check
    if (this.serialSet.has(serial)) {
        console.log('serial Number'+serial);
        this.showToast('Error', 'Duplicate serial in this SO', 'error');
        event.target.value = '';
        return;
    }

    try {
        const result = await validateSerial({
            serialNumber: serial,
            PmId: this.selectedPmId,
            soId: this.recordId
        });

        //  Add to table
        this.selectedWmsProducts = [...this.selectedWmsProducts, result];
        this.serialSet.add(serial);

        // Clear input for next serial
        event.target.value = '';

    } catch (error) {
        this.showToast(
            'Validation Failed',
            this.getErrorMessage(error),
            'error'
        );
        event.target.value = '';
    }
}

handleSerialKeydown(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        this.handleSerialSearch(event);
    }
}

    getErrorMessage(error) {
        if (error?.body?.message) {
            return error.body.message;
        }
        if (error?.body?.pageErrors?.length) {
            return error.body.pageErrors[0].message;
        }
        if (error?.message) {
            return error.message;
        }
        return 'Unknown error occurred';
    }

        handleRowAction(event) {
        if (event.detail.action.name === 'remove') {
            const row = event.detail.row;
            this.selectedWmsProducts = this.selectedWmsProducts.filter(r => r.Id !== row.Id);
            this.serialSet.delete(row.Serial_Number__c);
        }
    }



   connectedCallback()
    {
        console.log('15 recordId :'+this.recordId);
       // this.fetchProductsList();
    }
   
   changeCategory(event)  
 {
    let changedCat = event.target.value;
    console.log('25 Cat :'+changedCat);
    this.Category = changedCat;
    this.searchTerm = ''; 
    this.filteredProducts =[];
    console.log('25 Category:'+this.Category);
    this.disableSearch = this.Category==''?true:false;
    if(!this.disableSearch)
    {        
        this.fetchProductsList();
    }
 }
fetchProductsList()
{
    getProductMasterList({
        productCat : this.Category
    }).then(result=>{
        console.log('12 result :'+JSON.stringify(result));
        let productsList = result;
        let optionsList=[];
        let row;
        productsList.forEach(product => {
            console.log(`20 Product: ${product.Name}, Price: ${product.Stock_Price__c}`);
            row = {
                Id : product.Id,
                Name : product.Name,
                availableStock : product.Available_Stock__c,
                Price : 0,
                TotalPrice : 0,
                SerialNumber : null,
                Quantity:1,
                startSL :'',
                endSL :0,
                midSL:'',
                apendName : ''
            }
            optionsList = [...optionsList, row];
        });
        this.allProducts = optionsList;
        this.tempProducts = optionsList; 
        console.log('28 allProducts :'+JSON.stringify(this.allProducts));
        console.log('available stock' + availableStock);
    }).catch(error=>{
        console.log('14Error :'+JSON.stringify(error));
    });
} 
handleSearch(event)   
{
    console.log('inside Search Term');
    this.searchTerm = event.target.value.toLowerCase();
    console.log('searchTerm'+this.searchTerm);
        if (this.searchTerm) {
            this.filteredProducts = this.tempProducts.filter(product =>
                product.Name.toLowerCase().includes(this.searchTerm)
            );
        } else {
            this.filteredProducts = [];
        }
}

    // Add selected product to the array

   

    handleAddProduct(event) {
    const productId = event.target.dataset.id;
    console.log('Clicked Product Master Id:', productId);

    
    this.selectedPmId = productId;

    
    console.log('selectedPmId set to:', this.selectedPmId);

    let selectedProduct;
    this.itemSerial++;

    const pm = this.tempProducts.find(p => p.Id === productId);

    if (!pm) {
        console.error('Product Master not found in tempProducts');
        return;
    }

    selectedProduct = {
        Id: pm.Id,
        Name: pm.Name,
        availableStock: pm.Available_Stock__c,
        Price: 0,
        TotalPrice: 0,
        SerialNumber: null,
        Quantity: 1,
        startSL: '',
        endSL: 0,
        midSL: '',
        apendName: '',
        itemNo: this.itemSerial
    };

    this.selectedProducts = [selectedProduct]; // enforce single PM
    this.nextDisable = false;
    this.filteredProducts = [];
}
    // Remove product from selected list
      handleRemoveProduct(event) {
        const productIdtoRemove = event.target.dataset.id;
        console.log('87 productIdtoRemove:'+productIdtoRemove);
        const removedProduct = this.selectedProducts.find(product => product.Id == productIdtoRemove);
        console.log('88 removedProduct'+JSON.stringify(removedProduct));
        this.selectedProducts = this.selectedProducts.filter(product => product.Id != productIdtoRemove);
            this.tempProducts = [...this.tempProducts, removedProduct];            
        console.log('94 Selected selectedProducts:'+JSON.stringify(this.selectedProducts));
        console.log('95  tempProducts:'+JSON.stringify(this.tempProducts));
        this.nextDisable = this.selectedProducts.length>0?false:true;
        console.log('7666 nextDisable :'+this.nextDisable)
    }
     changeValue(event)
    {
       const rowId = event.target.dataset.id;
       console.log('82 inside changeValue'+rowId); 
       let value = event.target.value;
       let fieldName = event.target.name;
       let totalPrice;
       let changedPrice;
       console.log('82 value :'+value); 
       console.log('82 fieldName :'+fieldName); 
      // const mainProduct = this.allProducts.find(product => product.itemNo == rowId);
     //  console.log('91A mainProduct'+JSON.stringify(mainProduct));
       let chagedProduct = this.selectedProducts.find(product => product.itemNo == rowId);
       console.log('91AA chagedProduct'+JSON.stringify(chagedProduct));
       switch(fieldName)
       {
        case 'Quantity': value = value!=''?value:0;
                         totalPrice = parseFloat(chagedProduct.Price) * parseInt(value); 
                         chagedProduct.TotalPrice = totalPrice.toFixed(2);
                         chagedProduct.Quantity = value;

                         break; 
        case 'Serial Number': value = value!=''?value:null;
                            chagedProduct.SerialNumber = value;
                            break; 
        case 'Serial Start': value = value!=''?value:null;
                            chagedProduct.startSL = value;
                            break;   
        case 'Serial Mid': value = value!=''?value:null;
                            chagedProduct.midSL = value;
                            break; 
        case 'Serial End': value = value!=''?value:0;
                            chagedProduct.endSL = value;
                            break;
        case 'Price': value = value!=''?value:0;
                            chagedProduct.Price = value;
                            totalPrice = parseFloat(chagedProduct.Price) * parseInt(chagedProduct.Quantity); 
                           // chagedProduct.TotalPrice = totalPrice.toFixed(2);
                            chagedProduct.TotalPrice = totalPrice;
                            break;
        case 'Quantity Name': value = value!=''?value:'';
                              chagedProduct.apendName = value;
                              break;


       }
       console.log('101 Selected selectedProducts:'+JSON.stringify(this.selectedProducts));

    }
  SaveProducts(event)
    {
          if (!this.selectedWmsProducts.length) {
        this.showToast('Failed', 'No products to save', 'error');
        return;
    }

    const wmsIds = this.selectedWmsProducts.map(w => w.Id);

    saveProducts({
        soId: this.recordId,
        wmsIds: wmsIds
    })
    .then(res => {
        if (res === 'success') {
            this.showToast('Success', 'Products added to Sales Order', 'success');

            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: {
                    recordId: this.recordId,
                    objectApiName: 'Sales_Order__c',
                    actionName: 'view'
                }
            });
        } else {
            this.showToast('Failed', res, 'error');
        }
    })
    .catch(err => {
        this.showToast('Error', this.getErrorMessage(err), 'error');
    });
    }
clearFields()
{
    this.selectedProducts = [];
    this.nextDisable=true;
    this.showMainWindow=true;
    temp=0;
}    
    showToast(title, message, variant) {
        const toastevent = new ShowToastEvent({
            title: title,
            message: message,
            variant : variant
        });
        this.dispatchEvent(toastevent);
    }     
    showBulkEdit()
    {
        this.showMainWindow=false;        
    }
     backBulkEdit()
    {
        this.showMainWindow=true;        
    }
}