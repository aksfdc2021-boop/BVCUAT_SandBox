public class BVC_iEshipLabelController {

    
     public Shipment__c shipment { get; set; }
     public MAWB_Issue__c masterIssue {get; set;} 

    public BVC_iEshipLabelController(ApexPages.StandardController controller) {
        
        string shipId = ApexPages.currentPage().getParameters().get('id');
        this.shipment = (Shipment__c) controller.getRecord();
        string mawbNumber ;
             shipment =[SELECT Id,HAWB_No__c,Invoice_Number__c,MAWB_COMPLETE_YN__c,Tot_Chgs__c,Pkgs__c,Product_Description__c,
                        Gr_Wt_and_UOM_By_default_its_KGS__c, Name,IEShip_Status__c,MAWB__r.MAWB_Number__c,MAWB__r.id,MAWB__r.name,MAWB__c,
                        MAWB_No__c,Port_Name__c,Through__c,Port_Code__c,Port_Code__r.Name,Shipper_Name_TMS__c,ER_NO__c,GR_No__c,
                        Shipper_Name_TMS__r.name,Consignee_Address_Book__c,Consignee_Address_Book__r.name,Product__c,Product__r.name,Net_Weight__c
                        FROM Shipment__c where id=: shipId];
        
          mawbNumber = shipment.MAWB_No__c;
          if (String.isNotBlank(mawbNumber)) {
            
            masterIssue =[SELECT Id, Name, Port_Code__c,Port_Code__r.name,Port_Code__r.Country_Name__c, Port_Name__c, Invoice_Number__c, GR_Date__c, Shipper__c, 
                          Shipper_Address__c, Consignee__c, Consignee_Address__c, Remark__c, Add_Remark__c, AirLine__c, 
                          Flight_Number__c, Flight_Date__c, MAWB_Number__c, Flight_Date2__c, AIR_C_D__c, Master_AWB__c, Partner__c, 
                          Service_Network__c, Issue_Date__c, Country__c, GR_Number__c,Carrier_Partner__c,Carrier_Code__c,Other_Info__c,
                          Handling_Info__c,Account_Info__c,Product_Description__c,Freight_Type__c
                          FROM MAWB_Issue__c where MAWB_Number__c=:mawbNumber LIMIT 1];
         }
    }
    
    
    
    
}