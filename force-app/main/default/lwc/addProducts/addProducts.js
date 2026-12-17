import { LightningElement,api,track } from 'lwc';
import getProductMasterList from "@salesforce/apex/AddProductsHelper.getProductMasterList";
import saveProducts from "@salesforce/apex/AddProductsHelper.saveProducts";
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { NavigationMixin } from 'lightning/navigation';
export default class AddProducts extends NavigationMixin(LightningElement) 
{
    @track searchTerm = '';
    @track filteredProducts = [];
    @track selectedProducts = [];
    allProducts;
    tempProducts;
    showMainWindow=true;
    nextDisable=true;
    @track isEntryScreen = true;
    @track isReviewScreen = false;
    Category = 'None';
    disableSearch=true;
    @api recordId;
    @track itemSerial = 0;
    selectedRows = [];
    selectedRowIds = []
    connectedCallback()
    {
        console.log('15 recordId :'+this.recordId);
       // this.fetchProductsList();
    }

     reviewColumns = [
        {
        type: "button",
        initialWidth: 90,
        typeAttributes: {
            label: "Remove",
            name: "remove",
            variant: "destructive"
        }
    },
         { label: '#', fieldName: 'rowNumber', type: 'number', initialWidth: 60 },
        { label: 'Product Name', fieldName: 'Name' },    
        { label: 'Price', fieldName: 'Price', type: 'currency' }, 
        { label: 'Serial Number', fieldName: 'SerialNumber' }
    ];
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
        console.log('Item Added productId:'+productId);
        let t = this.tempProducts;
        // let selectedProduct = this.tempProducts.find(product => product.Id == productId);
        let selectedProduct;
        this.itemSerial = this.itemSerial+1;
        for(let i=0;i<this.tempProducts.length;i++)
        {
            if(this.tempProducts[i].Id == productId)
            {
                selectedProduct = {
                Id : this.tempProducts[i].Id,
                Name : this.tempProducts[i].Name,
                Price : 0,
                TotalPrice : 0,
                SerialNumber : null,
                Quantity:1,
                startSL :'',
                endSL :0,
                midSL:'',
                apendName : '',
                itemNo : this.itemSerial
            }
            }
        }
      //  this.tempProducts = this.tempProducts.filter(product => product.Id != productId);        
        console.log('Selected selectedProduct:'+JSON.stringify(selectedProduct));

        // Check if the product is already added commented the below on 15th july 25
    /*    if (!this.selectedProducts.some(product => product.Id == productId)) {
            this.selectedProducts = [...this.selectedProducts, selectedProduct];
        }*/
        console.log('97 Selected selectedProducts:'+JSON.stringify(this.selectedProducts));
        this.selectedProducts = [...this.selectedProducts, selectedProduct]; // added on 17th july 25
        this.nextDisable = this.selectedProducts.length>0?false:true;
        this.searchTerm=null;
        this.filteredProducts = [];
        console.log('59 Selected selectedProducts:'+JSON.stringify(this.selectedProducts));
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
       this.selectedProducts = [...this.selectedProducts];
    }
    SaveProducts(event)
    {
        console.log('105 SaveProducts');
        console.log('106 Selected selectedProducts:'+JSON.stringify(this.selectedProducts));
        let temp=0;
        let foundDupSlNo=0;
        console.log('146 temp :'+temp);
        let AllslNoArray = [];
        if(this.selectedProducts.length>0)
        {
            let slNoArray = [];
            for(let i=0;i<this.selectedProducts.length;i++) 
            {
                let found=0;
                let item = this.selectedProducts[i];
                if(item.startSL == null || item.startSL=='')
                {
                    console.log('startSL ');
                    found=1;
                    break;
                } 
               // if(item.endSL == null || item.endSL=='' || item.endSL==0)
                if(item.endSL == null || item.endSL=='')
                {
                    console.log('endSL ');
                    found=1;
                    break;
                } 
                if(item.midSL == null || item.midSL=='' || item.midSL==0)
                {
                    console.log('midSL ');
                    found=1;
                    break;
                }
                if(found==0)
                {
                    console.log('172');
                    let newString = item.startSL+item.midSL+item.endSL;
                    console.log('174 newString:'+newString);
                    for(let k=0;k<item.Quantity;k++)
                    {
                        let endValue = parseInt(item.endSL)+k;
                        console.log('182 endValue :'+endValue);
                        let eachSoNo = item.startSL+item.midSL+endValue;
                        console.log('182 eachSoNo :'+eachSoNo);
                        if(AllslNoArray.includes(eachSoNo))
                        {
                            foundDupSlNo=1;
                            this.showToast('Failed','Try with Different Serial Number Combinations','error');
                        }
                        else
                        {
                            AllslNoArray.push(eachSoNo);
                        }
                        
                    }
                    /*
                    if(slNoArray.includes(newString) && foundDupSlNo==0)
                    {
                        console.log('177 Found:'+newString);
                        foundDupSlNo=1;
                        this.showToast('Failed','Try with Different Serial Number Combinations','error');
                        break;
                    }
                    else
                    {
                        console.log('183 Added:'+newString);
                        slNoArray.push(newString);                        
                        console.log('185 slNoArray:'+slNoArray)
                    } */
                    
                }
            }

            for(let i=0;i<this.selectedProducts.length;i++) 
            {
                let item = this.selectedProducts[i];
                if(item.Quantity == null || item.Quantity=='' || item.Quantity==0)
                {
                    console.log('Quantity ');
                    temp=1;
                    break;
                }

                /*
                if(item.startSL == null || item.startSL=='')
                {
                    console.log('startSL ');
                    temp=1;
                    break;
                } 
                if(item.endSL == null || item.endSL=='')
                {
                    console.log('endSL ');
                    temp=1;
                    break;
                } 
                if(item.midSL == null || item.midSL=='' || item.midSL==0)
                {
                    console.log('midSL ');
                    temp=1;
                    break;
                } 
                */
                 if(item.SerialNumber == null || item.SerialNumber=='' || item.SerialNumber==0)
                {
                    console.log('SerialNumber ');
                    temp=1;
                    break;
                } 

                if(item.TotalPrice == null || item.TotalPrice=='' || item.TotalPrice==0)
                {
                    console.log('TotalPrice ');
                    temp=1;
                    break;
                }                             
            }
        }
        if(temp!=0 || foundDupSlNo!=0)
        {
            let msg = foundDupSlNo==1?'Try with Different Serial Number Combinations':'Fill All the Fields';
           this.showToast('Failed',msg,'error');
           temp=0;
           foundDupSlNo=0;
        }
        else
        {     
            console.log('153 Selected selectedProducts:'+JSON.stringify(this.selectedProducts))  
            saveProducts({
                poId:this.recordId,
                productsList : JSON.stringify(this.selectedProducts)
            }).then(res=>{
                if(res=='success')
                {
                    this[NavigationMixin.Navigate]({
                        type: 'standard__recordPage',
                        attributes: {
                            recordId: this.recordId,
                            objectApiName: 'Purchase_Order__c',
                            actionName: 'view'
                        }
                    });
                    this.showToast('Success','Records Successfully Stored','success');
                    this.clearFields();
                }
                else
                {
                   this.showToast('Failed While Storing',res,'error'); 
                }
            }).catch(err=>{
               // this.showToast('Failed',err,'error');
            });

        }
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
/*
     handleNext() {

        let serialSet = new Set();
        let index = 1;
        for (let item of this.selectedProducts) {

          
            if ( item.Quantity == null || item.Quantity=='' || item.Quantity==0) {
                this.showToast('Failed', 'Fill all required fields', 'error');
                console.log('enetred in null value check of qunatity');
                return;
            }
            if ( item.SerialNumber == null || item.SerialNumber== undefined ) {
                console.log('SERIAL NUMBER' +  item.SerialNumber);
                this.showToast('Failed', 'Fill all required fields', 'error');
                console.log('enetred in null value check of serial number');
                return;
            }
            if ( item.TotalPrice == null || item.TotalPrice=='' || item.TotalPrice==0) {
                this.showToast('Failed', 'Fill all required fields', 'error');
                console.log('enetred in null value check of price');
                return;
            }
           

            if (serialSet.has(item.SerialNumber)) {
                this.showToast('Failed', 'Duplicate Serial Numbers', 'error');
                return;
            }
            serialSet.add(item.SerialNumber);
             item.rowNumber = index++;
        }

        this.isEntryScreen = false;
        this.isReviewScreen = true;
    }  
    */

    handleNext() {

    let finalList = [];
    let globalSerialSet = new Set();
    let rowIndex = 1;

    for (let item of this.selectedProducts) {

        // ✅ Basic validations
        if (!item.Quantity || item.Quantity <= 0) {
            this.showToast('Failed', 'Quantity is required', 'error');
            return;
        }

        if (!item.SerialNumber) {
            this.showToast('Failed', 'Serial Number is required', 'error');
            return;
        }

        if (!item.TotalPrice || item.TotalPrice <= 0) {
            this.showToast('Failed', 'Total Price is required', 'error');
            return;
        }

        // ✅ Split serial into Prefix + Number (TYU + 100)
        const serialInput = item.SerialNumber.trim();

        const match = serialInput.match(/^(.*?)(\d+)$/);
        if (!match) {
            this.showToast('Failed', 'Serial must end with number (Example: TYU100)', 'error');
            return;
        }

        const prefix = match[1];        // TYU
        const startNumber = parseInt(match[2], 10); // 100

        // ✅ Expand quantity -> 1 row per serial
        for (let i = 0; i < item.Quantity; i++) {

            const newSerial = prefix + (startNumber + i);

            // ✅ Global duplicate check (across all products)
            if (globalSerialSet.has(newSerial)) {
                this.showToast('Failed', 'Duplicate Serial Found: ' + newSerial, 'error');
                return;
            }
            globalSerialSet.add(newSerial);

            // ✅ Create expanded row
            finalList.push({
                ...item,
                Quantity: 1,
                SerialNumber: newSerial,
                rowNumber: rowIndex++,
                itemNo: item.itemNo + '-' + (i + 1) // unique key for datatable
            });
        }
    }

    // ✅ Replace list with expanded records (review will show all rows)
    this.selectedProducts = finalList;

    // ✅ Show review screen
    this.isEntryScreen = false;
    this.isReviewScreen = true;
}
 

       handleRowSelection(event) {
        this.selectedRows = event.detail.selectedRows;
        this.selectedRowIds = this.selectedRows.map(row => row.itemNo);
    }

    /* ================= REMOVE SELECTED ================= */
    removeSelected() {
       if (this.selectedRowIds.length === 0) {
        this.showToast('Warning', 'Select at least one product', 'warning');
        return;
    }

    
    let remainingProducts = this.selectedProducts.filter(
        item => !this.selectedRowIds.includes(item.itemNo)
    );

  
    let index = 1;

    remainingProducts = remainingProducts.map(item => {
        let updatedItem = { ...item };

        updatedItem.rowNumber = index;

        updatedItem.SerialNumber = index.toString();

        index++;
        return updatedItem;
    });

    
    this.selectedProducts = remainingProducts;
    this.selectedRowIds = [];
    }

   

     finalSave() {
        saveProducts({
            poId: this.recordId,
            productsList: JSON.stringify(this.selectedProducts)
        })
        .then(result => {
            if (result === 'success') {

                this.showToast('Success', 'Products saved successfully', 'success');

                this[NavigationMixin.Navigate]({
                    type: 'standard__recordPage',
                    attributes: {
                        recordId: this.recordId,
                        objectApiName: 'Purchase_Order__c',
                        actionName: 'view'
                    }
                });

            } else {
                this.showToast('Failed', result, 'error');
            }
        })
        .catch(error => {
            this.showToast('Error', error.body.message, 'error');
        });
    }
     backBulkEdit()
    {
        this.showMainWindow=true;  
        this.isReviewScreen = false;      
    }
     backqtyScreen()
    {
       // this.showMainWindow=true;  
        this.isEntryScreen = true;
        this.isReviewScreen = false;      
    }
    handleReviewRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    if (actionName === 'remove') {

        // remove that single row
        this.selectedProducts = this.selectedProducts.filter(p => p.itemNo !== row.itemNo);

        // re-number rows after delete
        let index = 1;
        this.selectedProducts = this.selectedProducts.map(item => {
            return { ...item, rowNumber: index++ };
        });

        // clear selection
        this.selectedRowIds = [];
        this.selectedRows = [];

        this.showToast('Success', 'Row removed', 'success');
    }
}

}