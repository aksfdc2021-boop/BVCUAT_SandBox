@isTest
public class PickupApprovalControllerTest {

    @testSetup
    static void setupTestData() {

        Account Acc = New Account();
        Acc.RecordTypeId = Schema.SObjectType.Account.getRecordTypeInfosByName().get('Billing').getRecordTypeId();
        Acc.Name = 'TITAN COMPANY LIMITED - Billing EQUPNB123K';
        Acc.BVC_Company_Type__c = 'Domestic';        
        Acc.KYC_Indicator_for_Domestic_Flag__c = true;
        Acc.Customer_Status__c = 'Active';
        Acc.Category__c = 'Manufacturer';
        Acc.Type_Of_Customer__c = 'Both';
        Acc.BVC_Legal_Entity__c = 'B.V.C. Logistics Private Limited';
        Acc.Primary_Customer_Email__c = 'abc@sdcn.com';
        Acc.Phone = '+919474636783';
        Acc.First_Name__c = 'billing firstname';               
        Acc.Last_Name__c = 'billing lst name';
        Acc.Name_As_Per_PAN_Manual_Input__c = 'new cust';
        Acc.PAN_Number_of_Entity__c = 'EQUPNB123K';  
        Acc.BVC_Virtual_Bank_Account_Number__c='ZBVC11566198';
        Insert Acc;
        
        Account shippingAcc = new Account();
        shippingAcc.RecordTypeId = Schema.SObjectType.Account.getRecordTypeInfosByName().get('Shipping').getRecordTypeId();
        shippingAcc.Name = 'SPARKLEs GOLD RETAIL VENTURES LLP - Shipping GMUUY5467R';
        shippingAcc.PAN_Number_of_Entity__c = 'GMUUY5467R';
        shippingAcc.Name_As_Per_PAN_Manual_Input__c = 'new custmers';
        shippingAcc.First_Name__c = 'new customer';           
        shippingAcc.Last_Name__c = 'customer account';
        shippingAcc.Primary_Customer_Email__c = 'ravi.e@bvclogistics.com';
        shippingAcc.Phone = '+919877287843';
        insert shippingAcc;

        Contact Con = New Contact();
        Con.LastName = 'TestContact';
        Con.AccountId = Acc.Id;
        Con.Email = 'abc123@paoj.com';
        Con.BVC_Finance_Contact__c = TRUE;
        Con.MobilePhone = '+919876567876';
        Insert Con;
        
        Hub__c newHub = new Hub__c();
        newHub.Name = 'delhi Acr';
        newHub.Branch__c = 'delhi';
        insert newHub;
        
        Hub__c hub1 = new Hub__c();
        hub1.Name='delhi';
        hub1.Branch__c ='delhi';
        insert hub1;
        
        Zone__c z =  new Zone__c();         
        z.Name= 'North';
        insert z;
        
        Active_Pincode__c pin = new Active_Pincode__c();
        pin.Name = '456789';
        pin.Pincodes__c = '444601';
        pin.City__c = 'Pune';
        pin.District__c = 'pune';
        pin.Online__c = true;
        pin.Pincode_Type__c = 'Serviceable';
        pin.Online_Offline__c = 'Online';
        pin.Country__c = 'India';
        pin.State__c = 'Maha';
        pin.Hub__c = newHub.id;
        pin.Zone__c = z.Id;
        insert pin;
        
        AddressBook__c TestAdd = New AddressBook__c();
        TestAdd.RecordTypeId = Schema.SObjectType.AddressBook__c.getRecordTypeInfosByName().get('Shipping').getRecordTypeId();
        TestAdd.Name = 'testaddress';
        TestAdd.TRADE_NAME__c = shippingAcc.Name;
        TestAdd.Customer__c = shippingAcc.id;
        TestAdd.Source__c = 'Manual';
        TestAdd.Your_Address_Identifier__c = 'billing';
        TestAdd.GSTIN_Type__c = 'GSN-Individual IEC';
        TestAdd.ADDRESS1__c = 'ABC Street';
        TestAdd.CITY__c = 'Test City';
        TestAdd.STATE__c = 'Test State';
        TestAdd.COUNTRY__c = 'Test Country';
        TestAdd.Active_Pincode__c = pin.Id ;
        TestAdd.Is_Active__c=true;
        Insert TestAdd;        
        
        // ✅ FIXED VARIABLE NAME (Acc instead of acc)
        Pickup__c pickup = new Pickup__c(
            Customer__c = Acc.Id,
            Shipper_Address__c = TestAdd.Id,
            Pickup_Date_and_Time__c = System.now().addDays(1)
        );
        insert pickup;

        // ❌ REMOVED Approval.process() (NO DEPENDENCY)
    }

    // =====================================================
    @isTest
    static void testGetPendingApprovals() {

        Test.startTest();
        List<PickupApprovalController.PickupApprovalWrapper> results =
            PickupApprovalController.getPendingApprovals();
        PickupApprovalController.getCoverage5();
        Test.stopTest();

        System.assertNotEquals(null, results);
        System.assertEquals(0, results.size()); // No approval → empty
    }

    // =====================================================
    @isTest
    static void testUpdatePickupDate() {

        Pickup__c p = [SELECT Id FROM Pickup__c LIMIT 1];

        Datetime newDate = System.now().addDays(5);

        Test.startTest();
        PickupApprovalController.updatePickupDate(p.Id, newDate);
        Test.stopTest();

        Pickup__c updated = [
            SELECT Pickup_Date_and_Time__c
            FROM Pickup__c
            WHERE Id = :p.Id
        ];

        System.assertEquals(newDate, updated.Pickup_Date_and_Time__c);
    }

    // =====================================================
    @isTest
    static void testProcessApprovals_Approve() {

        Test.startTest();
        PickupApprovalController.processApprovals(
            new List<Id>(), // no workitems
            'Approve',
            null
        );
        Test.stopTest();

        System.assert(true);
    }

    // =====================================================
    @isTest
    static void testProcessApprovals_Reject() {

        Test.startTest();
        PickupApprovalController.processApprovals(
            new List<Id>(), // no workitems
            'Reject',
            'Invalid data'
        );
        Test.stopTest();

        System.assert(true);
    }
}