import { LightningElement,api,track } from 'lwc';
import { loadScript } from 'lightning/platformResourceLoader';
import JS_BARCODE from '@salesforce/resourceUrl/JsBarcode';
import getRecordDetails from "@salesforce/apex/BarcodeGeneratorController.getRecordDetails"; 
export default class BarcodeGenerator extends LightningElement {
    barcodeInitialized = false;
    @api recordId;
    @api objectApiName;
    @track NameForBarCode='unKnown';
    connectedCallback() {
        console.log('AA 9 recordId'+this.recordId);
        console.log('BB 9 objectApiName'+this.objectApiName);
        if(this.recordId!=null && this.recordId!='')
        {
           getRecordDetails({recordId:this.recordId,objectApiName :this.objectApiName }).then(res=>
           {
            console.log('16 res :'+res);
            if(res!=null && res!='')
            {
                console.log('16 res :'+res);
                this.NameForBarCode = res;
                this.getBarcode();
            }
            
           }
           ).catch(err=>{
                console.log('19 error :'+JSON.stringify(err));
                this.getBarcode();
           });
        }
        else{
            this.getBarcode();
        }

    }

getBarcode()
{
         if (this.barcodeInitialized) {
            return;
        }
        // Load the script
        loadScript(this, JS_BARCODE)
            .then(() => {
                // The script has loaded successfully
                this.barcodeInitialized = true;
                this.generateBarcode();
            })
            .catch(error => {
                // Handle any errors during script loading
                console.error('Error loading JsBarcode', error);
            });   
}

    generateBarcode() {
        // Find the SVG element using this.template.querySelector
        const svgElement = this.template.querySelector('.barcode');
        
        // Use the global JsBarcode function which is now available in the window scope
        if (svgElement && window.JsBarcode) {
            window.JsBarcode(svgElement,this.NameForBarCode, {
                format: "CODE128",
                lineColor: "#000",
                width: 1.5,
                height: 50,
                displayValue: true
            });
        }
    }
}