global class KYCPanVerificationBatch implements Database.Batchable<SObject>, Database.AllowsCallouts {

    global Database.QueryLocator start(Database.BatchableContext BC) {

        return Database.getQueryLocator(
            [SELECT Id,Name,PAN_Number_of_Entity__c ,KYC_Status__c,KARZAA_KYC_Verified__c,
             KARZAA_Name_As_Per_PAN__c,Name_As_Per_PAN_Manual_Input__c,KYC_Error_Message__c,KYC_Status_Code__c 
             From Account where RecordType.Name='Billing' AND Customer_Status__c ='Active' AND KARZAA_KYC_Verified__c !=true ]
        );
    }

    global void execute(Database.BatchableContext BC, List<Account> scope) {

        for(Account acc : scope){

            try{
                if(acc.PAN_Number_of_Entity__c != null){
                    KYCPanVerificationAPI.verifyPanAPI(acc.Id, acc.PAN_Number_of_Entity__c);
                }
            }
            catch(Exception e){
                System.debug('PAN Verification Failed for Account: '+acc.Id+' Error: '+e.getMessage());
            }
        }

    }

    global void finish(Database.BatchableContext BC){

        System.debug('PAN Verification Batch Completed');

    }
}