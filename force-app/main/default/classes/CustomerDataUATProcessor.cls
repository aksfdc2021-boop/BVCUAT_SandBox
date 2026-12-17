public with sharing class CustomerDataUATProcessor {

    /* =========================================
       PROCESS SINGLE ACCOUNT
       Runs:
       1. PAN Validation
       2. Address Duplicate Detection
    ========================================= */
    
    public static void processSingleAccount(Id accountId){

        if(accountId == null){
            System.debug('Account Id is null. Stopping execution.');
            return;
        }

        System.debug('========== CUSTOMER DATA PROCESS START ==========');
        System.debug('Processing Account Id: ' + accountId);

        /* -----------------------------------------
           STEP 1 – FETCH ACCOUNT
        ----------------------------------------- */

        List<Account> accList = [
            SELECT Id,
                   Name,
                   Customer_Status__c,
                   PAN_Number_of_Entity__c,
                   AI_Remarks__c,
                   AI_Shortcode__c
            FROM Account
            WHERE Id = :accountId
            LIMIT 1
        ];

        if(accList.isEmpty()){
            System.debug('Account not found.');
            return;
        }

        Account acc = accList[0];

        System.debug('Account Name: ' + acc.Name);
        System.debug('Customer Status: ' + acc.Customer_Status__c);

        /* -----------------------------------------
           STEP 2 – RUN PAN VALIDATION
        ----------------------------------------- */

        if(acc.Customer_Status__c == 'Active'){

            System.debug('Running PAN Validation...');

            try{

                AccountPANValidatorUAT.validatePAN(accList);

                Database.SaveResult[] results = Database.update(accList,false);

                for(Database.SaveResult sr : results){

                    if(sr.isSuccess()){
                        System.debug('PAN Validation updated successfully.');
                    }
                    else{
                        for(Database.Error err : sr.getErrors()){
                            System.debug('PAN Validation Error: ' + err.getMessage());
                        }
                    }
                }

            }
            catch(Exception e){
                System.debug('PAN Validation failed: ' + e.getMessage());
            }

        }
        else{
            System.debug('Account not Active. PAN validation skipped.');
        }

        /* -----------------------------------------
           STEP 3 – RUN ADDRESS DUPLICATE DETECTION
        ----------------------------------------- */

        System.debug('Running Address Duplicate Detection...');

        try{

            OneCustomerAddressDuplicateProcessor.processCustomer(accountId);

            System.debug('Address duplicate detection completed.');

        }
        catch(Exception ex){
            System.debug('Address Duplicate Detection Error: ' + ex.getMessage());
        }

        System.debug('========== CUSTOMER DATA PROCESS END ==========');
    }
}