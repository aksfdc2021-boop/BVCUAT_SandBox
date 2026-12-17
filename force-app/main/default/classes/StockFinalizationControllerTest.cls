@isTest
public class StockFinalizationControllerTest {
  
    @testSetup
    public static void setupData(){
        
           Linehaul__c l = new Linehaul__c();
           l.MAWB_Number__c = '456 852 686';
            
           insert l;
        
           port__c p = new port__c();
           p.Country_Name__c = 'india';
           p.Country_Code__c ='IND';
           p.code__c = 'IND';
           p.Name = 'IND';
        
           insert p; 
            
            
          shipment__c s = new shipment__c();  
          s.RecordTypeId = Schema.SObjectType.shipment__c.getRecordTypeInfosByName().get('IEShip').getRecordTypeId();
          s.MAWB_No__c = '456 852 686';
          s.Through__c = 'UPS';
          s.MAWB__c = l.id;
          s.Bill_Number__c = 545644;
          s.HAWB_No__c = 'IPKS56445';  
          s.Tracking_No__c = 'TRK5454';
          s.Gr_Wt_and_UOM_By_default_its_KGS__c = 54.2;
          s.Fright_Type__c = 'Prepaid';
          insert s;
              
         MAWB_Issue__c m = new MAWB_Issue__c();
          m.Name = '456 852 686';
          m.Partner__c ='UPS';
          m.MAWB_Number__c = '456 852 686';
          m.Port_Code__c = p.id;
          insert m;
        
          hub__c hb = new hub__c();
          hb.name ='HYDERABAD';
          HB.Hub_Type__c = 'International'; 
          insert hb;
              
    }
    
    @isTest
    public static void testisUserAllowed(){
        
        User u = [SELECT User_Hub__c FROM User WHERE Id = :UserInfo.getUserId() ];
        List<Hub__c> hubs = [SELECT Id FROM Hub__c  WHERE Name = :u.User_Hub__c AND Hub_Type__c = 'International' LIMIT 1];
        
        Test.startTest();
        
        stockfinalizationController.isUserAllowed();
        
        Test.stopTest();
    }
    
    @isTest
    public static void testgetFinalizedShipments(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,name,MAWB_Number__c FROM MAWB_Issue__c LIMIT 1];
        
        
        test.startTest();
          stockfinalizationController.getFinalizedShipments(missue.MAWB_Number__c, missue.Partner__c); 
        test.stopTest();
    }
     @isTest
    public static void testgetMawbIssue(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,name,MAWB_Number__c FROM MAWB_Issue__c LIMIT 1];
        
        
        test.startTest();
          stockfinalizationController.getMawbIssue(missue.MAWB_Number__c); 
        test.stopTest();
    }
      @isTest
    public static void testfetchShipmentsByMAWB(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,Port_Code__r.name,name,MAWB_Number__c FROM MAWB_Issue__c LIMIT 1];
        
        
        test.startTest();
          stockfinalizationController.fetchShipmentsByMAWB(missue.MAWB_Number__c,missue.Partner__c,missue.Port_Code__r.name);  
        test.stopTest();
    }
          @isTest
    public static void testfetchDocuments(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,Port_Code__r.name,name,MAWB_Number__c FROM MAWB_Issue__c LIMIT 1];
        
        
        test.startTest();
          stockfinalizationController.fetchDocuments(missue.MAWB_Number__c);  
          stockfinalizationController.fetchDocumentsWIthTc(missue.MAWB_Number__c);  
       
        test.stopTest();
    }
     @isTest
    public static void testWrapperMethods(){
        
        List<Shipment__c> ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,Port_Code__r.name,name,MAWB_Number__c FROM MAWB_Issue__c LIMIT 1];
        
         List<stockfinalizationController.ShipmentWrapper> wrapperList = new List<stockfinalizationController.ShipmentWrapper>();

        for (Shipment__c s : ship) {
            stockfinalizationController.ShipmentWrapper sw = new stockfinalizationController.ShipmentWrapper();
            sw.shipmentId = s.Id;
            sw.weight = 25;
            wrapperList.add(sw);
        }
    
        String shipmentData = JSON.serialize(wrapperList);

        
        test.startTest();
          stockfinalizationController.CustomCompletion(shipmentData);  
          stockfinalizationController.draftSave(shipmentData);  
          stockfinalizationController.sendShipments(shipmentData);       
        test.stopTest();
    }
     @isTest
    public static void testUpdateMawbIssueDetails(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,Port_Code__r.name,name,MAWB_Number__c FROM MAWB_Issue__c LIMIT 1];
        
        
        test.startTest();
          stockfinalizationController.updateMawbIssueDetails(missue.Id, 'testhandle', 'testotherInfo', 'testAccInfo', 'HS45', 'Testremak', 'test pd', 'Prepaid');     
        test.stopTest();
    }
    @isTest
    public static void testExcelAndSavePdf(){
        
        Shipment__c ship = [SELECT Id,MAWB_No__c,Through__c,MAWB__c,MAWB__r.id FROM Shipment__c LIMIT 1];
        MAWB_Issue__c missue = [SELECT Id,Partner__c ,Port_Code__r.name,name,MAWB_Number__c FROM MAWB_Issue__c LIMIT 1];
        List<id>shipmentIds = new list<id>();
        shipmentIds.add(ship.id);
        
        test.startTest();
          stockfinalizationController.savePdf(shipmentIds);  
          stockfinalizationController.generateExcel(shipmentIds);  
          stockfinalizationController.generateShipmentCSV(shipmentIds);
          stockfinalizationController.removeHawbBulk(shipmentIds);
        test.stopTest();
    }   
   
    
}