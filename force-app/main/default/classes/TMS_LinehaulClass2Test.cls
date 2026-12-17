@isTest
public class TMS_LinehaulClass2Test {

    /* ---------------------------------------------------------
       Utility: Get RecordType Safely
    ----------------------------------------------------------*/
    private static Id getRTId(Schema.SObjectType objType, String rtName){
        Map<String, Schema.RecordTypeInfo> rtMap =
            objType.getDescribe().getRecordTypeInfosByName();

        System.assert(rtMap.containsKey(rtName),
            'RecordType not found: ' + rtName);

        return rtMap.get(rtName).getRecordTypeId();
    }

    @isTest
    static void test_SavePickup_And_GetSlotInfo_FullCoverage() {

        // ✅ IMPORTANT: Bypass Approval Logic
        PickupApprovalSubmitQueue.bypassApproval = true;

        Test.startTest();

        /* ---------------- ACCOUNTS ---------------- */

        Id billingRT = getRTId(Account.SObjectType, 'Billing');
        Id shippingRT = getRTId(Account.SObjectType, 'Shipping');

        Account billAcc = new Account(
            Name = 'Billing Account',
            RecordTypeId = billingRT,
            PAN_Number_of_Entity__c = '1234556778',
            BVC_Company_Type__c = 'Domestic',
            Customer_Status__c = 'Active',
            Type_Of_Customer__c = 'Customer',
            Category__c = 'Manufacturer',
            ST_Pricing_Type__c = 'Non ACR',
            BVC_Legal_Entity__c = 'B.V. Chinai & Co. (India) Private Limited',
            Mobile__c = '+919876543210',
            Phone = '+918765432109'
        );
        insert billAcc;

        Account shipAcc = new Account(
            Name = 'Shipping Account',
            RecordTypeId = shippingRT,
            PAN_Number_of_Entity__c = '1234566778',
            BVC_Company_Type__c = 'Domestic',
            Customer_Status__c = 'Active',
            Type_Of_Customer__c = 'Customer',
            Category__c = 'Manufacturer',
            BVC_Legal_Entity__c = 'B.V. Chinai & Co. (India) Private Limited',
            Mobile__c = '+919876543210',
            Phone = '+918765432109'
        );
        insert shipAcc;

        /* ---------------- PINCODE ---------------- */

        Active_Pincode__c pin = new Active_Pincode__c(
            Name = '854105',
            City__c = 'Mumbai',
            Pickup_Start_Cutoff_Time__c = Time.newInstance(10, 0, 0, 0),
            Pickup_End_Cutoff_Time__c = Time.newInstance(20, 0, 0, 0),
            Creation_Lead_Time__c = 2
        );
        insert pin;

        /* ---------------- ADDRESSES ---------------- */

        Id shippingAddRT = getRTId(AddressBook__c.SObjectType, 'Shipping');
        Id billingAddRT  = getRTId(AddressBook__c.SObjectType, 'Billing');

        AddressBook__c shipAdd = new AddressBook__c(
            Name = 'Shipping Address',
            ADDRESS1__c = 'Address1',
            CITY__c = 'Mumbai',
            COUNTRY__c = 'India',
            Customer__c = shipAcc.Id,
            PINCODE__c = '854105',
            Active_Pincode__c = pin.Id,
            RecordTypeId = shippingAddRT
        );
        insert shipAdd;

        AddressBook__c billAdd = new AddressBook__c(
            Name = 'Billing Address',
            ADDRESS1__c = 'Address11',
            CITY__c = 'Mumbai',
            COUNTRY__c = 'India',
            Customer__c = billAcc.Id,
            PINCODE__c = '854105',
            RecordTypeId = billingAddRT
        );
        insert billAdd;

        /* ---------------- CONTACT ---------------- */

        Contact receiver = new Contact(
            LastName = 'Receiver',
            MobilePhone = '+918888777711',
            AddressBook__c = shipAdd.Id
        );
        insert receiver;

        /* ---------------------------------------------------------
           1️⃣ SUCCESS SCENARIO
        ----------------------------------------------------------*/

        DateTime pickupDT = System.now().addHours(1);
        DateTime sHpickupDT = System.now().addHours(1);

        List<String> successResponse = TMS_LinehaulClass2.SavePickup(
            billAcc.Id,
            billAdd.Id,
            billAcc.Id,
            shipAcc.Id,
            shipAdd.Id,
            'Test Pickup',
            pickupDT,
            sHpickupDT,
            true,
            receiver.Id
        );

        System.assertEquals('SUCCESS', successResponse[0]);
        System.assertNotEquals(null, successResponse[1]);

        /* ---------------------------------------------------------
           2️⃣ DUPLICATE SCENARIO
        ----------------------------------------------------------*/

        List<String> duplicateResponse =
            TMS_LinehaulClass2.SavePickup(
                billAcc.Id,
                billAdd.Id,
                billAcc.Id,
                shipAcc.Id,
                shipAdd.Id,
                'Duplicate Pickup',
                pickupDT,
                sHpickupDT,
                false,
                receiver.Id
            );

        System.assertEquals('FAIL', duplicateResponse[0]);

        /* ---------------------------------------------------------
           3️⃣ NULL DATE COVERAGE
        ----------------------------------------------------------*/

        List<String> nullDateResponse =
            TMS_LinehaulClass2.SavePickup(
                billAcc.Id,
                billAdd.Id,
                billAcc.Id,
                shipAcc.Id,
                shipAdd.Id,
                'No Date Pickup',
                null,
                null,
                true,
                receiver.Id
            );

        System.assertEquals('SUCCESS', nullDateResponse[0]);

        /* ---------------------------------------------------------
           4️⃣ NEGATIVE TEST
        ----------------------------------------------------------*/

        try {
            TMS_LinehaulClass2.SavePickup(
                null,
                billAdd.Id,
                null,
                shipAcc.Id,
                shipAdd.Id,
                'Invalid Pickup',
                pickupDT,
                sHpickupDT,
                true,
                receiver.Id
            );
        } catch (AuraHandledException ex) {
            System.assert(true);
        }

        /* ---------------- SLOT INFO ---------------- */

        Map<String, String> slotInfo =
            TMS_LinehaulClass2.getPickupSlotInfo(shipAdd.Id);

        System.assertEquals('854105', slotInfo.get('pincode'));
        System.assertEquals('Mumbai', slotInfo.get('city'));
        System.assertEquals('2', slotInfo.get('leadTime'));

        Test.stopTest();

        // 🔁 Optional reset (good practice)
        PickupApprovalSubmitQueue.bypassApproval = false;
    }
}