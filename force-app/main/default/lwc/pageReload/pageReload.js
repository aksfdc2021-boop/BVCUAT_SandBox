import { LightningElement } from 'lwc';
import { refreshApex } from '@salesforce/apex';
export default class PageReload extends LightningElement 
{
  connectedCallback() {
      location.reload();
  }
}