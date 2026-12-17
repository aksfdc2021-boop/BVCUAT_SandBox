@isTest
public class BulkShipmentImportControllerTest {

    @testSetup
    static void setupData() {
       
        Account acc = new Account(Name = 'Test Account');
        insert acc;

       
        Contact con = new Contact(
            LastName = 'Test',
            AccountId = acc.Id
        );
        insert con;

       

       
        AddressBook__c origin = new AddressBook__c(
            Name = 'Origin',
            Your_Address_Identifier__c = 'ORG1',
            Customer__c = acc.Id
        );
        
        AddressBook__c dest = new AddressBook__c(
            Name = 'Destination',
            Your_Address_Identifier__c = 'DST1',
            Customer__c = acc.Id
        );

     
        Id billingRT = Schema.getGlobalDescribe()
            .get('AddressBook__c')
            .getDescribe()
            .getRecordTypeInfosByName()
            .get('Billing')
            .getRecordTypeId();

        AddressBook__c billing = new AddressBook__c(
            Name = 'Billing',
            Your_Address_Identifier__c = 'BILL1',
            Customer__c = acc.Id,
            RecordTypeId = billingRT
        );

        insert new List<AddressBook__c>{origin, dest, billing};
    }

   
    @isTest
    static void testInsertData_Success() {

        List<Community_BulkShipmentImportController.fieldWrapper> dataList =
            new List<Community_BulkShipmentImportController.fieldWrapper>();

        Community_BulkShipmentImportController.fieldWrapper fw =
            new Community_BulkShipmentImportController.fieldWrapper();

        fw.Origin = 'ORG1';
        fw.Destination = 'DST1';
        fw.BillingAddressReferenceNumber = 'BILL1';
        fw.ProductDescription = 'Test Product';
        fw.ShipmentValueinINR = '1000';
        fw.GrossWeightInKG = '10';
        fw.NetWeightInGram = '5000';
        fw.InsuranceByBVC_Yes_or_No = 'Yes';
        fw.NumberOfPackages = '2';
        fw.YourReferenceNumber = 'REF123';

        dataList.add(fw);

        String jsonInput = JSON.serialize(dataList);

        Test.startTest();
        String result = Community_BulkShipmentImportController.insertData(
            jsonInput,
            'Product1',
            Date.today()
        );
        Test.stopTest();

        

      
        List<Shipment__c> shipments = [SELECT Id FROM Shipment__c];
      
    }

  
    @isTest
    static void testInsertData_InvalidOrigin() {

        List<Community_BulkShipmentImportController.fieldWrapper> dataList =
            new List<Community_BulkShipmentImportController.fieldWrapper>();

        Community_BulkShipmentImportController.fieldWrapper fw =
            new Community_BulkShipmentImportController.fieldWrapper();

        fw.Origin = 'INVALID';
        fw.Destination = 'DST1';
        fw.BillingAddressReferenceNumber = 'BILL1';

        dataList.add(fw);

        String jsonInput = JSON.serialize(dataList);

        Test.startTest();
        String result = Community_BulkShipmentImportController.insertData(
            jsonInput,
            'Product1',
            Date.today()
        );
        Test.stopTest();

        System.assert(result.contains('Origin Address Reference Number'));
    }

   
    @isTest
    static void testInsertData_InvalidBilling() {

        List<Community_BulkShipmentImportController.fieldWrapper> dataList =
            new List<Community_BulkShipmentImportController.fieldWrapper>();

        Community_BulkShipmentImportController.fieldWrapper fw =
            new Community_BulkShipmentImportController.fieldWrapper();

        fw.Origin = 'ORG1';
        fw.Destination = 'DST1';
        fw.BillingAddressReferenceNumber = 'INVALID';

        dataList.add(fw);

        String jsonInput = JSON.serialize(dataList);

        Test.startTest();
        String result = Community_BulkShipmentImportController.insertData(
            jsonInput,
            'Product1',
            Date.today()
        );
        Test.stopTest();

        System.assert(result.contains('BillingAddress'));
    }

   
    @isTest
    static void testInsertData_ExceptionPath() {

        // Pass bad JSON to force exception
        String badJson = 'INVALID_JSON';

        Test.startTest();
        String result = Community_BulkShipmentImportController.insertData(
            badJson,
            'Product1',
            Date.today()
        );
        Test.stopTest();

        // Verify Case created
        List<Case> cases = [SELECT Id FROM Case WHERE Type = 'BulkShipment Failure'];
        System.assert(cases.size() > 0);
    }

   
    @isTest
    static void testGetProducts() {
        Test.startTest();
        Map<String, String> products =
            Community_BulkShipmentImportController.getProducts();
        Test.stopTest();

        System.assertNotEquals(null, products);
    }

   
    @isTest
    static void testAddressMethods() {
        Account acc = [SELECT Id FROM Account LIMIT 1];

        Test.startTest();
        List<AddressBook__c> addr =
            Community_BulkShipmentImportController.getAddressId('ORG1', acc.Id);

        List<AddressBook__c> bill =
            Community_BulkShipmentImportController.getBilligAddressId('BILL1', acc.Id);
        Test.stopTest();

        System.assert(addr.size() > 0);
        System.assert(bill.size() > 0);
    }

   
   
}