import { LightningElement, track } from 'lwc';
import getTrackingDetails from '@salesforce/apex/IndigoAWBTrackingController.getTrackingDetails';

export default class Indigo_TrackAWB extends LightningElement {
    @track awbPrefix = '312';
    @track awbInput;
    @track trackingData;
    @track awbNumber;
    @track origin;
    @track destination;
    @track originName;
    @track destinationName;
    @track flightNo;
    @track pieces;
    @track weight;
    @track lastActivity;
    @track Description;
    @track statusFlowLeft = [];
    @track statusFlowRight = [];
    @track bookingData = [];
    @track historyData = [];
    @track table3Data = [];
     @track table1Data = [];
    @track table9Data ;
    @track error;
    @track errorMessage;
    @track OriginairportName;
     @track destairportName;
   @track trackingData;
    @track relatedShipments = []; 
    bookingColumns = [
        { label: 'Status', fieldName: 'Milestone' },
        { label: 'Station', fieldName: 'Station' },
        { label: 'Dest', fieldName: 'Destination' },
        { label: 'Pcs', fieldName: 'Pieces' },
        { label: 'Weight', fieldName: 'PiecesWeight' },
        { label: 'Flight#', fieldName: 'FlightNo' },
        { label: 'Event Date-Time', fieldName: 'UpdatedOn' }
    ];
    table1Columns = [
        { label: 'AWBNumber', fieldName: 'AWBNumber' },
        { label: 'Station', fieldName: 'Station' },
        { label: 'Milestone', fieldName: 'Milestone' },
        { label: 'Pcs', fieldName: 'Pieces' },
        { label: 'Weight', fieldName: 'PiecesWeight' },
        { label: 'Flight#', fieldName: 'FlightNo' },
        { label: 'Flight Date', fieldName: 'FlightDate' },
        { label: 'Org', fieldName: 'Origin' },
        { label: 'Dest', fieldName: 'Destination' },
        { label: 'ULD No', fieldName: 'ULDNO' },
        { label: 'Event Date-Time', fieldName: 'UpdatedOn' }
    ];

    historyColumns = [
        { label: 'Station', fieldName: 'Station' },
        { label: 'Milestone', fieldName: 'Milestone' },
        { label: 'Pcs', fieldName: 'Pieces' },
        { label: 'Weight', fieldName: 'PiecesWeight' },
        { label: 'Flight#', fieldName: 'FlightNo' },
        { label: 'Flight Date', fieldName: 'FlightDate' },
        { label: 'Org', fieldName: 'Origin' },
        { label: 'Dest', fieldName: 'Destination' },
        { label: 'Event Date-Time', fieldName: 'UpdatedOn' }
    ];
    table3Columns = [
    { label: 'Sr No', fieldName: 'SrNo', type: 'number' },
    { label: 'Station', fieldName: 'Station', type: 'text' },
    { label: 'Airport Name', fieldName: 'AirportName', type: 'text' },
    { label: 'AWB Number', fieldName: 'AWBNumber', type: 'text' },
    { label: 'Milestones', fieldName: 'Milestones', type: 'text' },
    { label: 'Previous Milestone', fieldName: 'PrevMilestone', type: 'text' },
    { label: 'Previous Pieces Weight', fieldName: 'PrevPiecesWeight', type: 'text' }
];
 table9Columns = [
        { label: 'AWBNumber', fieldName: 'AWBNumber' },
        { label: 'DO Number', fieldName: 'DONumber' },
        { label: 'Flight Info', fieldName: 'FlightInfo' },
        { label: 'Actual Pcs', fieldName: 'ActualPieces' },
        { label: 'Actual Weight', fieldName: 'ActualWeight' },
        { label: 'DOLink', fieldName: 'DOLink' },
        { label: 'Issued To', fieldName: 'IssuedTo' }
       
    ]

    handlePrefixChange(event) {
        this.awbPrefix = event.target.value;
    }

    handleInputChange(event) {
        this.awbInput = event.target.value;
    }

    handleSearch() {
          this.errorMessage = null;
        this.trackingData = null;

        getTrackingDetails({ awbNumber: this.awbInput })
            .then(result => {
                 if (result && result.ErrorCode && result.ErrorCode !== '0') {
                // ✅ Show only error screen
                this.errorMessage = `AWB ${this.awbInput}: ${result.ErrorDesc}`;
                this.trackingData = null; // hide all other UI
                this.relatedShipments = null;
            }else{
                this.trackingData = result;
                 this.relatedShipments = result.relatedShipments || [];

                if (result && result.Table2 && result.Table2.length > 0) {
                    const t2 = result.Table2[0];
                    this.awbNumber = t2.AWBNumber;
                    this.origin = t2.Origin;
                    this.destination = t2.Destination;
                    this.originName = t2.Station;
                    this.destinationName = t2.Destination;
                    this.flightNo = t2.FlightNo;
                    this.pieces = t2.Pieces;
                    this.weight = t2.PiecesWeight;

                    // Split left and right statuses (for origin/destination flow)
                    this.statusFlowLeft = result.Table2.filter(r => r.Origin === this.origin);
                    this.statusFlowRight = result.Table2.filter(r => r.Destination === this.destination);
                     
                    this.bookingData = result.Table2;
                    this.historyData = result.Table2;
                    this.table1Data = result.Table1;
                    this.table9Data = result.Table9;
                     this.table3Data = result.Table9;
                }

                if (result.Table7 && result.Table7.length > 0) {
                    this.lastActivity = result.Table7[0].LastActivity;
                    this.Description = result.Table7[0].Description;
                }
                
               if (result.Table3 && result.Table3.length > 0) {
                    const t3 = result.Table3[0];
                    const t4 = result.Table3[1];
                    this.OriginairportName = t3.AirportName; 
                    this.destairportName = t4.AirportName;
                }  
      
               
                
            }
               
            })
            .catch(error => {
                this.error = error.body ? error.body.message : error.message;
            });
    }
    get hasShipments() {
    return this.relatedShipments && this.relatedShipments.length > 0;
}
get hasError() {
    return this.errorMessage && this.errorMessage.length > 0;
}
get hasSuccess() {
    return this.trackingData && !this.hasError;
}
get hasTable3() {
    return this.table3Data && this.table3Data.length > 0;
}
handleRefresh() {
    this.errorMessage = null;
    this.error = null;
    this.trackingData = null;
    this.relatedShipments = [];
    this.awbNumber = null;
    this.origin = null;
    this.destination = null;
    this.originName = null;
    this.destinationName = null;
    this.flightNo = null;
    this.pieces = null;
    this.weight = null;
    this.lastActivity = null;
    this.Description = null;
    this.OriginairportName = null;
    this.destairportName = null;
    this.bookingData = [];
    this.historyData = [];
}
}