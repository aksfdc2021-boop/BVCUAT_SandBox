/*
 * Class Name      : CustomSNNSearchComponentController
 * Author          : rafi.khan@bvclogistics.com
 * Created Date    : Feb 25, 2026
 * Description     : This class implements for custom lookup by SNN.  
 */

public class CustomSNNSearchComponentController {

    // Method to fetch lookup search result   
    @AuraEnabled(cacheable=true)
    public static list<sObject> fetchLookupData(string searchKey , string sObjectApiName , String recType) {    
        List < sObject > sObjList = new List < sObject > ();
        string sText = '%' + searchKey + '%';
        //string sWildCardText =  recType;
        string sQuery = 'Select Id,Shipping_Note_Number__c From ' + sObjectApiName + ' Where Shipping_Note_Number__c Like : sText order by Name ASC LIMIT 10' ;
        
    system.debug('sQuery--->'+sQuery);
    for (sObject obj: database.query(sQuery)) {
        sObjList.add(obj);
    }
    System.debug('sObjList---'+sObjList);
    return sObjList;
}
}