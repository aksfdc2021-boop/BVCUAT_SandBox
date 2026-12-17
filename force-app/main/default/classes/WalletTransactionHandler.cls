public class WalletTransactionHandler {

    public static void handleAfterInsert(List<Wallet_Transaction_History__c> txnList){

        Map<Id, List<Wallet_Transaction_History__c>> customerTxnMap = new Map<Id, List<Wallet_Transaction_History__c>>();
        Set<Id> customerIds = new Set<Id>();

        // Step 1: Filter only CREDIT transactions with customer
        for(Wallet_Transaction_History__c txn : txnList){
            if(txn.CB_Customer__c != null && txn.CB_Transaction_Type__c == 'Credit'){
                
                customerIds.add(txn.CB_Customer__c);

                if(!customerTxnMap.containsKey(txn.CB_Customer__c)){
                    customerTxnMap.put(txn.CB_Customer__c, new List<Wallet_Transaction_History__c>());
                }
                customerTxnMap.get(txn.CB_Customer__c).add(txn);
            }
        }

        if(customerIds.isEmpty()) return;

        // Step 2: Get customers
        Map<Id, Account> accMap = new Map<Id, Account>(
            [SELECT Id, CB_Total_Wallet_Balance__c 
             FROM Account 
             WHERE Id IN :customerIds]
        );

        List<Account> accToUpdate = new List<Account>();
        List<Wallet_Transaction_History__c> txnToUpdate = new List<Wallet_Transaction_History__c>();

        // Step 3: Process per customer
        for(Id accId : customerTxnMap.keySet()){

            Account acc = accMap.get(accId);
            Decimal runningBalance = acc.CB_Total_Wallet_Balance__c;

            if(runningBalance == null){
                runningBalance = 0;
            }

            for(Wallet_Transaction_History__c txn : customerTxnMap.get(accId)){

                runningBalance += txn.CB_Amount__c;

                // 🔥 FIX: create new instance (NOT modifying Trigger.new)
                Wallet_Transaction_History__c txnUpdate = new Wallet_Transaction_History__c(
                    Id = txn.Id,
                    CB_Balance_After_Transaction__c = runningBalance
                );

                txnToUpdate.add(txnUpdate);
            }

            acc.CB_Total_Wallet_Balance__c = runningBalance;
            accToUpdate.add(acc);
        }

        if(!accToUpdate.isEmpty()){
            update accToUpdate;
        }

        if(!txnToUpdate.isEmpty()){
            update txnToUpdate;
        }
    }
}