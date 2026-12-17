import { LightningElement, wire } from 'lwc';
import getTatData from '@salesforce/apex/TatDashboard.getTatData';

export default class ShipmentTATDashboard extends LightningElement {
    rows = [];
    currentTime;

    connectedCallback() {
        this.currentTime = new Date().toLocaleString();
    }

    @wire(getTatData)
    wiredData({ error, data }) {
        if (data) {
            this.rows = data;
        } else if (error) {
            console.error('Apex Error:', error);
        }
    }

    get hasData() {
        return this.rows && this.rows.length > 0;
    }
}