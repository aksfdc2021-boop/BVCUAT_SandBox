@isTest
public class IEShipControllerTest {

    @testSetup
    static void setupData() {

        Account acrAccount = BVCL_TestDataFactory.createCustomer('ACR Account','Billing',true);
        Account nonAcrAccount = BVCL_TestDataFactory.createCustomer('NonACRAccount','Billing',true);

        // ✅ ONLY ONE CORRECT HUB
        Hub__c hub = new Hub__c(
            Name = 'BKC',
            Branch__c = 'MUMBAI',
            Hub_Type__c = 'International'
        );
        insert hub;

        Active_Pincode__c pin = BVCL_TestDataFactory.CreatePincode('110025', hub.id, 'Delhi', 'South', true);

        AddressBook__c address = BVCL_TestDataFactory.CreateAddress(
            'Billing',
            nonAcrAccount.id,
            'Line 1',
            pin.id,
            'Cityyy',
            true
        );

        BVCL_TestDataFactory.CreateShipment(acrAccount.id, nonAcrAccount.id, null, nonAcrAccount.id, null, true);

        // User setup
        User u = [SELECT Id FROM User WHERE Id = :UserInfo.getUserId()];
        u.User_Hub__c = 'BKC';
        update u;

        // Contact
        insert new Contact(
            LastName = 'Default Contact',
            Default__c = true,
            AddressBook__c = address.Id
        );

        // Linehaul
        insert new Linehaul__c(MAWB_Number__c = 'MAWB123');

        // MAWB Issue
        insert new MAWB_Issue__c(MAWB_Number__c = 'MAWB123', Partner__c = 'DHL');
    }

    // ---------------- SUCCESS ----------------
    @isTest
    static void testCreateShipmentSuccess() {

        Hub__c hub = [
            SELECT Id FROM Hub__c 
            WHERE Name = 'BKC' AND Hub_Type__c = 'International' 
            LIMIT 1
        ];

        Account acc = [SELECT Id FROM Account LIMIT 1];
        Linehaul__c lh = [SELECT MAWB_Number__c FROM Linehaul__c LIMIT 1];
        AddressBook__c add = [SELECT Id FROM AddressBook__c LIMIT 1];

        Shipment__c shipment = new Shipment__c(
            Origin_Hub__c = hub.Id,
            Type__c = 'IEShip',
            MAWB_No__c = lh.MAWB_Number__c,
            Origin_Address_Name__c = add.Id,
            Shipper_Name_TMS__c = acc.Id
        );

        Test.startTest();
        Id shipmentId = IEShipController.createShipment(shipment);
        Test.stopTest();

        System.assertNotEquals(null, shipmentId);
    }

    // ---------------- INVALID TYPE ----------------
    @isTest
    static void testCreateShipmentInvalidType() {

        Hub__c hub = [
            SELECT Id FROM Hub__c 
            WHERE Name = 'BKC' AND Hub_Type__c = 'International' 
            LIMIT 1
        ];

        Linehaul__c lh = [SELECT MAWB_Number__c FROM Linehaul__c LIMIT 1];

        Shipment__c shipment = new Shipment__c(
            Origin_Hub__c = hub.Id,
            Type__c = 'WrongType',
            MAWB_No__c = lh.MAWB_Number__c
        );

         Boolean isExceptionThrown = false;

        Test.startTest();
        try {
            IEShipController.createShipment(shipment);
        } catch (Exception e) {
            isExceptionThrown = true;
        }
        Test.stopTest();

    }

    // ---------------- INVALID HUB ----------------
    @isTest
    static void testCreateShipmentInvalidHubMapping() {

        Hub__c hub = new Hub__c(
            Name = 'UNKNOWN',
            Hub_Type__c = 'International'
        );
        insert hub;

        Linehaul__c lh = [SELECT MAWB_Number__c FROM Linehaul__c LIMIT 1];

        Shipment__c shipment = new Shipment__c(
            Origin_Hub__c = hub.Id,
            Type__c = 'IEShip',
            MAWB_No__c = lh.MAWB_Number__c
        );

         Boolean isExceptionThrown = false;
        
        Test.startTest();
        try {
            IEShipController.createShipment(shipment);
        } catch (Exception e) {
            isExceptionThrown = true;
        }
        Test.stopTest();

    }

    // ---------------- USER ACCESS ----------------
    @isTest
    static void testIsUserAllowed() {

        Test.startTest();
        Boolean result = IEShipController.isUserAllowed();
        Test.stopTest();

        System.assertEquals(true, result);
    }

    // ---------------- MAWB ----------------
    @isTest
    static void testGetMAWBByPartner() {

        Test.startTest();
        List<MAWB_Issue__c> result = IEShipController.getMAWBByPartner('DHL');
        Test.stopTest();

        System.assert(result.size() > 0);
    }

    // ---------------- CURRENCY ----------------
    @isTest
    static void testGetCurrencies() {

        Test.startTest();
        List<Currency_Conv_Master__mdt> currencies = IEShipController.getCurrencies();
        Test.stopTest();

        System.assertNotEquals(null, currencies);
    }
}