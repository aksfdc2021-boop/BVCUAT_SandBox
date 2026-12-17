@isTest
public class KYCPanVerificationBatchTest {

    @isTest
    public static void testmethod1(){
        
         Account Acc = New Account();
        Acc.RecordTypeId = Schema.SObjectType.Account.getRecordTypeInfosByName().get('Billing').getRecordTypeId();
        Acc.Name = 'Senco Gold Limited - Billing AADCS6985J';
        Acc.BVC_Company_Type__c = 'Domestic';        
        Acc.KYC_Indicator_for_Domestic_Flag__c = true;
        Acc.Customer_Status__c = 'Active';
        Acc.Category__c = 'Manufacturer';
        Acc.Type_Of_Customer__c = 'Both';
        Acc.BVC_Legal_Entity__c = 'B.V.C. Logistics Private Limited';
        Acc.Primary_Customer_Email__c = 'abc@sdcn.com';
        Acc.Phone = '94746367837';
        Acc.BillingState = 'MH';
        Acc.BillingPostalCode = '431122';
        
        Acc.First_Name__c = 'billing firstname';               
        Acc.Last_Name__c = 'billing lst name';
        //      Acc.Name_As_Per_PAN__pc = 'EQUPNB123K';
        Acc.Name_As_Per_PAN_Manual_Input__c = 'Senco Gold Limited';
        Acc.PAN_Number_of_Entity__c = 'AADCS6985J';      
        Insert Acc;
        
        test.startTest();
        
            KYCPanVerificationBatch batch = new KYCPanVerificationBatch();

            Database.executeBatch(batch, 1);

        test.stopTest();
      }
}