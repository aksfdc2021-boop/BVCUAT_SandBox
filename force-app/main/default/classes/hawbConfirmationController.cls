public class hawbConfirmationController {
    
  
    
       @AuraEnabled
      public static List<shipment__c> fetchShipmentsByMAWB(string mawb, string partner){
       
         List<shipment__c> records= [SELECT Id,HAWB_No__c,Invoice_Number__c,MAWB_COMPLETE_YN__c,Tot_Chgs__c,Pkgs__c,Product_Description__c,Multi_Product_Description__c,
                                     Gr_Wt_and_UOM_By_default_its_KGS__c, Name,IEShip_Status__c,MAWB__r.MAWB_Number__c,
                                     MAWB__r.id,MAWB__r.name,MAWB__c, MAWB_No__c,Port_Name__c,Through__c,Port_Code__c,
                                     Port_Code__r.Name,Shipper_Name_TMS__r.name,Shipper_Name_TMS__c,consignee_Address_Book__c,
                                     Consignee_Address_Book__r.name,Product__c,Product__r.name,Net_Weight__c
                                     FROM shipment__c
                                     WHERE MAWB_No__c =:mawb AND MAWB_COMPLETE_YN__c = false AND Through__c=:partner AND IEShip_Status__c='Draft']; 
        
        return records; 
    }
    
     @AuraEnabled(cacheable=true)
        public static Boolean isUserAllowed() {
        
            User u = [SELECT User_Hub__c FROM User WHERE Id = :UserInfo.getUserId() ];
        
            List<Hub__c> hubs = [SELECT Id FROM Hub__c  WHERE Name = :u.User_Hub__c AND Hub_Type__c = 'International' LIMIT 1];
        
            return !hubs.isEmpty();
        }
    
    @AuraEnabled
    public static void updateMawbStatusBulk(List<Id> shipmentIds) {
    
        List<shipment__c> updates = new List<shipment__c>();
    
        for(Id idVal : shipmentIds){
            updates.add(new shipment__c(
                Id = idVal,
                MAWB_COMPLETE_YN__c = true
            ));
        }
    
        update updates;
    }

    

  }