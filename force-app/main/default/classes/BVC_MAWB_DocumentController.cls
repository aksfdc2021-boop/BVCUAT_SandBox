public class BVC_MAWB_DocumentController {

    public Id shipmentId {get; set;}
     public shipment__c Shipment {get; set;}
     public Linehaul__c masterawb {get; set;}
     public MAWB_Issue__c masterIssue {get; set;} 
     public List<Id> selectedShipmentIds {get; set;}
     public String nameStr { get; set; }
     public String billStr  { get; set; }
     public String trackStr  { get; set; }
     public integer pieces  { get; set; }
     public Decimal grsWt  { get; set; }
     public Boolean showTC { get; set; }

    public BVC_MAWB_DocumentController() {
        shipmentId = ApexPages.currentPage().getParameters().get('shipmentId');
        String tcParam = ApexPages.currentPage().getParameters().get('showTC');

        showTC = (tcParam == 'true');
    
        System.debug('Show TC: ' + showTC);
       
        String shipmentIdsParam = ApexPages.currentPage().getParameters().get('shipmentIds');
        
        selectedShipmentIds = new List<Id>();

        if (shipmentIdsParam != null) {
            for (String sId : shipmentIdsParam.split(',')) {
                if (!String.isBlank(sId)) {
                    selectedShipmentIds.add((Id)sId);
                }
            }
        }

        if(shipmentId != null){
            Shipment = [ SELECT Id,mawb__r.id, Name,Through__c, Consignee_Address_Book__c,Consignee_Address_Book__r.name, Shipper_Name_TMS__c,
                         Shipper_Name_TMS__r.name, Net_Weight__c,Origin_Address_Name__c,Origin_Address_Name__r.name,
                          Consignee_Address_Name__c,Shipper_Name_TMS__r.Account_Number__c
                         FROM shipment__c
                         WHERE mawb__r.id = :shipmentId
                         LIMIT 1];
        } 
        
        string mawbNumber ;
        if(shipmentid != null){
            masterawb = [select id, name, MAWB_Number__c from Linehaul__c where id=:shipmentId];
            mawbNumber = masterawb.MAWB_Number__c;
        }
        
        if (String.isNotBlank(mawbNumber)) {
            
            masterIssue =[SELECT Id, Name, Port_Code__c,Port_Code__r.name,Port_Code__r.Country_Name__c, Port_Name__c, Invoice_Number__c, GR_Date__c, Shipper__c, 
                          Shipper_Address__c, Consignee__c, Consignee_Address__c, Remark__c, Add_Remark__c, AirLine__c, 
                          Flight_Number__c, Flight_Date__c, MAWB_Number__c, Flight_Date2__c, AIR_C_D__c, Master_AWB__c, Partner__c, 
                          Service_Network__c, Issue_Date__c, Country__c, GR_Number__c,Carrier_Partner__c,Carrier_Code__c,Other_Info__c,
                          Handling_Info__c,Account_Info__c,Product_Description__c,Freight_Type__c
                          FROM MAWB_Issue__c where MAWB_Number__c=:mawbNumber LIMIT 1];
         }
                
        
     
        List<shipment__c> shiList = [ SELECT Id,Gr_Wt_and_UOM_By_default_its_KGS__c,mawb__r.id,HAWB_No__c,Bill_Number__c,Through__c,Tracking_No__c, Name, Consignee_Address_Book__c,Consignee_Address_Book__r.name, Shipper_Name_TMS__c,Shipper_Name_TMS__r.name, Net_Weight__c
                         FROM shipment__c
                         WHERE mawb__r.id = :shipmentId AND id IN:selectedShipmentIds ]; 
        
            pieces = selectedShipmentIds.size();
            nameStr = '';
            billStr = '';
            trackStr = '';
            grsWt = 0;
        
            for (shipment__c ieShip : shiList) {
                    nameStr += ieShip.HAWB_No__c + '<br/>';
                    billStr += (ieShip.Bill_Number__c != null ? String.valueOf(ieShip.Bill_Number__c): '') + '<br/>';
                    trackStr += (ieShip.Tracking_No__c != null ? ieShip.Tracking_No__c : '') + '<br/>';
                  
                if (ieShip.Gr_Wt_and_UOM_By_default_its_KGS__c != null) {
                        grsWt += ieShip.Gr_Wt_and_UOM_By_default_its_KGS__c;
                    }
                }
            }
    
        public Boolean getIsFedEx() {
           return Shipment != null && Shipment.Through__c == 'FedEx';
           
        }
            
        public Boolean getIsUPS() {
            return Shipment != null && Shipment.Through__c == 'UPS';
        } 
        
         public Boolean getIsPrepaid() {
            return masterIssue != null && masterIssue.Freight_Type__c == 'Prepaid';
        } 
        public Boolean getIsCollect() {
            return masterIssue != null && masterIssue.Freight_Type__c == 'Collect';
        } 
    
   

   
}