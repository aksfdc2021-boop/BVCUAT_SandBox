public class pickupB2CHelper {
    public static void cancelPickups()
    {
        
        try
        {
            RecordType rt = [ Select Id from RecordType where Name = 'B2C / eShip' limit 1 ];
            List<Pickup__c> pkList = [ Select Id,Name,Pickup_Status__c,(select Id,Customer__c,Shipper_Name_TMS__c,Customer_Product_Category__c,
                                       Origin_Address_Name__c,Number_of_Secure_Bags__c,Pickup__c from Shipments__r) from Pickup__c where
                                      RecordTypeId = :rt.Id and Pickup_Status__c != 'Completed' and B2C_Validity_Days__c>3 ];             
            if(pkList.size()>0)
            {
                List<Shipment__c> shipList = new List<Shipment__c>();
                Map<Id, Shipment__c> newMap = new Map<Id, Shipment__c>();
                List<Pickup__c> pickupList2Cancel = new List<Pickup__c>();
                for(Pickup__c p:pkList)
                {
                    if(p.Shipments__r!=null)
                    {
                        integer totalShipments = p.Shipments__r.size();
                        integer found =0;
                        if(totalShipments>0)
                        {
                            for(Shipment__c sh : p.Shipments__r)
                            {
                                if(sh.Number_of_Secure_Bags__c==0)
                                { 
                                    found= found+1;
                                }
                            } 
                            if(found == totalShipments && totalShipments>0)
                            {
                                p.Pickup_Status__c='Cancelled';
                                pickupList2Cancel.add(p);
                            }
                        }                        
                    }
                }
                if(pickupList2Cancel.size()>0)
                {
                    update pickupList2Cancel;  
                }                
            }
            
        }catch(exception e)
        {
            System.debug('pickupB2CRecreateHelper cancelPickups ERROR :'+e.getMessage());
        }
    }
    
    public static void pickupRegenrate()
    {        
        try
        {
            RecordType rt = [ Select Id from RecordType where Name = 'B2C / eShip' limit 1 ];
            List<Pickup__c> pkList = [ SELECT Id,Name,(select Id,Customer__c,Shipper_Name_TMS__c,Customer_Product_Category__c,
                                       Origin_Address_Name__c,Number_of_Secure_Bags__c,Pickup__c from Shipments__r) from Pickup__c where
                                      RecordTypeId = :rt.Id and Pickup_Status__c != 'Completed'];             
            if(pkList.size()>0)
            {
                List<Shipment__c> shipList = new List<Shipment__c>();
                Map<Id, Shipment__c> newMap = new Map<Id, Shipment__c>();
                for(Pickup__c p:pkList)
                {
                    if(p.Shipments__r!=null)
                    {
                        integer totalShipments = p.Shipments__r.size();
                        integer found =0;
                        if(totalShipments>0)
                        {
                            List<Shipment__c> collectedShipments = new List<Shipment__c>();
                            Map<Id, Shipment__c> collectedShipMap = new Map<Id, Shipment__c>();
                            for(Shipment__c sh : p.Shipments__r)
                            {
                                if(sh.Number_of_Secure_Bags__c==0)
                                { 
                                    found= found+1;
                                    sh.Pickup__c =null;
                                    collectedShipments.add(sh);
                                    collectedShipMap.put(sh.Id,sh);
                                }
                            } 
                            if(found!=0 && found!=totalShipments)
                            {
                                shipList.addAll(collectedShipments);
                                newMap.putAll(collectedShipMap);
                            }
                        }                        
                    }
                }
                if(shipList.size()>0)
                {
                    // shipmentHelperforeShip.checkShipment(newMap,null,'insert','after',shipList);  
                }                
            }
            
        }catch(exception e)
        {
            System.debug('pickupB2CRecreateHelper pickupRegenrate ERROR :'+e.getMessage());
        }
    }
    
}