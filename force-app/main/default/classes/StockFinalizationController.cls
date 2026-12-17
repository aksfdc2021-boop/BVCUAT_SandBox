public class StockFinalizationController {

     @AuraEnabled(cacheable=true)
        public static Boolean isUserAllowed() {
        
            User u = [SELECT User_Hub__c FROM User WHERE Id = :UserInfo.getUserId() ];
        
            List<Hub__c> hubs = [SELECT Id FROM Hub__c  WHERE Name = :u.User_Hub__c AND Hub_Type__c = 'International' LIMIT 1];
        
            return !hubs.isEmpty();
        }
    
      @AuraEnabled
      public static List<Shipment__c> getFinalizedShipments(String mawb,string partner){
       
         List<Shipment__c> records= [SELECT Id,HAWB_No__c,Invoice_Number__c,MAWB_COMPLETE_YN__c,Tot_Chgs__c,Pkgs__c,Product_Description__c,
                                            Gr_Wt_and_UOM_By_default_its_KGS__c, Name,IEShip_Status__c,MAWB__r.MAWB_Number__c,MAWB__r.id,MAWB__r.name,MAWB__c,
                                            MAWB_No__c,Port_Name__c,Through__c,Port_Code__c,Port_Code__r.Name,Shipper_Name_TMS__c,
                                            Shipper_Name_TMS__r.name,Consignee_Address_Book__c,Consignee_Address_Book__r.name,Product__c,Product__r.name,Net_Weight__c
                                            FROM Shipment__c
                                            WHERE MAWB_No__c =:mawb AND MAWB_COMPLETE_YN__c =true AND Through__c=:partner]; 
        
        return records;
    }
    
   @AuraEnabled(cacheable=true)
    public static MAWB_Issue__c getMawbIssue(String mawbNumber){
        
        return [ SELECT Id, MAWB_Number__c, Flight_Date__c, Flight_Number__c,Port_Code__c,Port_Code__r.Name,
                    Shipper__r.Name, Shipper_Address__c,Consignee__r.Name, Consignee_Address__c,Port_Name__c, Remark__c
                    FROM MAWB_Issue__c
                    WHERE MAWB_Number__c = :mawbNumber
                    LIMIT 1
                ];
    }
    
    @AuraEnabled
    public static List<Shipment__c> fetchShipmentsByMAWB(string mawb, string partner, string port){
       
         List<Shipment__c> records= [SELECT Id,HAWB_No__c,Invoice_Number__c,MAWB_COMPLETE_YN__c,Tot_Chgs__c,Pkgs__c,Product_Description__c,
                                     Gr_Wt_and_UOM_By_default_its_KGS__c, Name,IEShip_Status__c,MAWB__r.MAWB_Number__c,MAWB__r.id,MAWB__r.name,MAWB__c,
                                     MAWB_No__c,Port_Name__c,Through__c,Port_Code__c,Port_Code__r.Name,Shipper_Name_TMS__c,Shipper_Name_TMS__r.name,
                                     Consignee_Address_Book__c,Consignee_Address_Book__r.name,Product__c,Product__r.name,Net_Weight__c,Multi_Product_Description__c
                                      FROM Shipment__c
                                      WHERE MAWB__r.MAWB_Number__c =: mawb AND MAWB_COMPLETE_YN__c = true AND Through__c=:partner]; 
        
        return records;
    }
    
    @AuraEnabled(cacheable=true)
    public static List<Port__c> getPorts() {
        return [SELECT Id, Name FROM Port__c ORDER BY Name ASC];
    }
   
    @AuraEnabled
    public static List<Id> savePdf(List<Id> shipmentIds) {
    
        if (shipmentIds == null || shipmentIds.isEmpty()) {
            throw new AuraHandledException('No shipments selected');
        }
        
        Set<Id> mawbId = new Set<Id>();
        string MAWB ;
        List<Shipment__c> shipments = [SELECT Id,MAWB__r.MAWB_Number__c,MAWB__r.id,MAWB__r.Name, MAWB_No__c, HAWB_No__c FROM Shipment__c WHERE Id IN :shipmentIds];
        
        for(Shipment__c ie: shipments){
            mawbId.add(ie.MAWB__r.id);
            MAWB = ie.MAWB__r.MAWB_Number__c;
        }

        List<ContentVersion> contentVersions = new List<ContentVersion>();
        Map<Id, Id> versionToShipment = new Map<Id, Id>();
    
     for (ID mawbRecId : mawbId) {
        
          
            String shipmentIdsStr = String.join(shipmentIds, ',');
        
           
            PageReference noTcPage = Page.BVC_MAWB_Document_VF;
            noTcPage.getParameters().put('shipmentId', mawbRecId);
            noTcPage.getParameters().put('shipmentIds', shipmentIdsStr);
            noTcPage.getParameters().put('showTC', 'false');
         
        Blob noTcBlob;
         if(!test.isRunningTest()){
               noTcBlob = noTcPage.getContentAsPDF();
         }else{
              noTcBlob = Blob.valueOf('Test PDF');
         }
           
        
            ContentVersion noTcCV = new ContentVersion();
            noTcCV.Title = 'MAWB_' + MAWB ;
            noTcCV.PathOnClient = 'MAWB_' + MAWB + '.pdf';
            noTcCV.VersionData = noTcBlob;
        
            contentVersions.add(noTcCV);

           
            PageReference tcPage = Page.BVC_MAWB_Document_VF;
            tcPage.getParameters().put('shipmentId', mawbRecId);
            tcPage.getParameters().put('shipmentIds', shipmentIdsStr);
            tcPage.getParameters().put('showTC', 'true');
        
          Blob tcBlob;
          if(!test.isRunningTest()){
             tcBlob = tcPage.getContentAsPDF();
          }else{
               tcBlob = Blob.valueOf('Test PDF');
          }
            ContentVersion tcCV = new ContentVersion();
            tcCV.Title = 'MAWB_T_' + MAWB ;
            tcCV.PathOnClient = 'MAWB_T_' + MAWB + '.pdf';
            tcCV.VersionData = tcBlob;
        
            contentVersions.add(tcCV);
        
     }
       
        insert contentVersions;
    
        // Map versions back to shipment
       Integer index = 0;

        for (Id mawbRecId : mawbId) {
        
            // WITHOUT TC
            versionToShipment.put(contentVersions[index++].Id, mawbRecId);
        
            // WITH TC
            versionToShipment.put(contentVersions[index++].Id, mawbRecId);
        }
    
        
        List<ContentVersion> insertedVersions = [SELECT Id, ContentDocumentId FROM ContentVersion  WHERE Id IN :versionToShipment.keySet()];
    
        List<ContentDocumentLink> links = new List<ContentDocumentLink>();
        List<Id> documentIds = new List<Id>();
    
        for (ContentVersion cv : insertedVersions) {
    
            documentIds.add(cv.ContentDocumentId);
    
            links.add(new ContentDocumentLink(ContentDocumentId = cv.ContentDocumentId,
                                              LinkedEntityId = versionToShipment.get(cv.Id),
                                              ShareType = 'V',
                                              Visibility = 'AllUsers' ));
            }
        
            insert links;
    
            return documentIds;
    }
    
    @AuraEnabled(cacheable=false)
    public static void sendShipments(string shipmentData) {
    
            System.debug('RAW JSON: ' + shipmentData);
    
        List<ShipmentWrapper> data =(List<ShipmentWrapper>) JSON.deserialize(shipmentData,List<ShipmentWrapper>.class);
    
        System.debug('Parsed Data: ' + data);
    
        List<Shipment__c> shipmentsToUpdate = new List<Shipment__c>();
    
        for (ShipmentWrapper sw : data) {
    
            shipmentsToUpdate.add(new Shipment__c(
                Id = sw.shipmentId,
                Actual_Weight__c = sw.weight,
                Send_Date__C = system.today(),
                IEShip_Status__c = 'Sent'
            ));
        }
    
        update shipmentsToUpdate;
    
     
        List<Id> shipmentIds = new List<Id>();
        for (ShipmentWrapper sw : data) {
            shipmentIds.add(sw.shipmentId);
        }
    
        List<Id> docIds = StockFinalizationController.savePdf(shipmentIds);
     //    StockFinalizationController.sendEmailToShipper(shipmentIds);
        
    }
    
      @AuraEnabled
    public static void draftSave(string shipmentData){
        
        
        List<ShipmentWrapper> data =(List<ShipmentWrapper>) JSON.deserialize(shipmentData,List<ShipmentWrapper>.class);
    
        System.debug('Parsed Data: ' + data);
    
        List<shipment__c> shipmentsToUpdate = new List<shipment__c>();
    
        for (ShipmentWrapper sw : data) {
    
            shipmentsToUpdate.add(new shipment__c(
                Id = sw.shipmentId,
                Actual_Weight__c = sw.weight,
                IEShip_Status__c = 'Draft',
                MAWB_COMPLETE_YN__c = false
            ));
        }
    
        update shipmentsToUpdate;
        
      
    }
    
    
       @AuraEnabled
    public static void CustomCompletion(string shipmentData){
        
        
        List<ShipmentWrapper> data =(List<ShipmentWrapper>) JSON.deserialize(shipmentData,List<ShipmentWrapper>.class);
    
        System.debug('Parsed Data: ' + data);
    
        List<shipment__c> shipmentsToUpdate = new List<shipment__c>();
    
        for (ShipmentWrapper sw : data) { 
    
            shipmentsToUpdate.add(new shipment__c(
                Id = sw.shipmentId,
                IEShip_Status__c = 'custom completion'
            ));
        }
    
        update shipmentsToUpdate;
        
       
    }
    
       public class ShipmentWrapper {
        @AuraEnabled public Id shipmentId;
        @AuraEnabled public Decimal weight;
           
      }
   @AuraEnabled
    public static void removeHawbBulk(List<Id> shipmentIds){
    
        if(shipmentIds == null || shipmentIds.isEmpty()){
            throw new AuraHandledException('No records selected');
        }
    
        List<shipment__c> updates = new List<shipment__c>();
    
        for(Id idVal : shipmentIds){
            updates.add(new shipment__c(
                Id = idVal,
                MAWB__c = null
            ));
        }
    
        update updates;
    }
    
    @AuraEnabled
    public static List<Id> fetchDocuments(string mawb) {
        
            List<linehaul__c> mawbList =[select id,name , MAWB_Number__c from Linehaul__c where MAWB_Number__c=:mawb];
       //ist<shipment__c> shipList =[select id,name,MAWB__c,MAWB__r.id,MAWB__r.MAWB_Number__c from shipment__c WHERE ID IN:shipmentIds ];
          Id mawbId;
         String mawbNumber ;
        if (!mawbList.isEmpty()) {
                mawbId = mawbList[0].id;
                mawbNumber = mawbList[0].MAWB_Number__c;
            }
    
    
                List<ContentDocumentLink> links = [SELECT Id,LinkedEntityId,ContentDocumentId,ContentDocument.Title, ContentDocument.FileType,ContentDocument.CreatedDate
                                                    FROM ContentDocumentLink
                                                    WHERE LinkedEntityId=:mawbId
                                                    AND ContentDocument.Title= :('MAWB_' + mawbNumber)
                                                    ORDER BY ContentDocument.CreatedDate DESC LIMIT 1 ];
            
                List<Id> docIds = new List<Id>();
            
                for (ContentDocumentLink l : links) {
                    docIds.add(l.ContentDocumentId);
                }
            
                return docIds;
    }
      @AuraEnabled
    public static List<Id> fetchDocumentsWIthTc(string mawb){
        
        List<linehaul__c> mawbList =[select id,name , MAWB_Number__c from Linehaul__c where MAWB_Number__c=:mawb];
       //ist<shipment__c> shipList =[select id,name,MAWB__c,MAWB__r.id,MAWB__r.MAWB_Number__c from shipment__c WHERE ID IN:shipmentIds ];
          Id mawbId;
         String mawbNumber ;

            if (!mawbList.isEmpty()) {
                mawbId = mawbList[0].id;
                mawbNumber = mawbList[0].MAWB_Number__c;
            }
    
                List<ContentDocumentLink> links = [SELECT Id,LinkedEntityId,ContentDocumentId,ContentDocument.Title, ContentDocument.FileType,ContentDocument.CreatedDate
                                                    FROM ContentDocumentLink
                                                    WHERE LinkedEntityId =: mawbId
                                                    AND ContentDocument.Title=:('MAWB_T_' + mawbNumber)
                                                    ORDER BY ContentDocument.CreatedDate DESC LIMIT 1 ];
            
                List<Id> docIds = new List<Id>();
            
                for (ContentDocumentLink l : links) {
                    docIds.add(l.ContentDocumentId);
                }
            
                return docIds;
    }
    
    @AuraEnabled
    public static void updateMawbIssueDetails(Id mawbId,String handlingInfo,String otherInfo, String accountInfo, String hsCode,String remark,String productDescription,string freightType) {
    
        MAWB_Issue__c rec = new MAWB_Issue__c(
                                    Id = mawbId,
                                    Handling_Info__c = handlingInfo,
                                    Other_Info__c = otherInfo,
                                    Account_Info__c = accountInfo,
                                    HS_Code__c = hsCode,
                                    Remark__c = remark,
                                    Product_Description__c = productDescription,
                                    Freight_Type__c = freightType
                            );
    
        update rec; 
    }
    
    @AuraEnabled
    public static String generateShipmentCSV(List<Id> shipmentIds) {
    
        List<shipment__c> records = [SELECT Name,MAWB_No__c,Port_Code__r.Name,Shipper_Name_TMS__r.Name,Consignee_Address_Book__r.Name,Product__r.Name,
                                            Net_Weight__c,Gr_Wt_and_UOM_By_default_its_KGS__c
                                            FROM shipment__c  WHERE Id IN :shipmentIds];
    
        String csv = '';
    
        csv += 'Shipment No,Shipper,Consignee,Net Weight,Gross Weight,BVC Product,Port\n';
        
        for(shipment__c rec : records){
    
            csv += '"' + rec.Name + '",'
                + '"' + (rec.Shipper_Name_TMS__r.Name != null ? rec.Shipper_Name_TMS__r.Name : '') + '",'
                + '"' + (rec.Consignee_Address_Book__r.Name != null ? rec.Consignee_Address_Book__r.Name : '') + '",'
                + '"' + (rec.Net_Weight__c != null ? rec.Net_Weight__c : 0) + '",'
                + '"' + (rec.Gr_Wt_and_UOM_By_default_its_KGS__c != null ? rec.Gr_Wt_and_UOM_By_default_its_KGS__c : 0) + '",'
                + '"' + (rec.Product__r.Name != null ? rec.Product__r.Name : '') + '",'
                + '"' + (rec.Port_Code__r.Name != null ? rec.Port_Code__r.Name : '') + '"\n';
        }
    
        return csv;
    }
    
    @AuraEnabled
    public static String generateExcel(List<Id> shipmentIds) {

    List<shipment__c> shipments = [ SELECT Name,MAWB_Date__c,Pkgs__c,Port_Code__r.Name,MAWB__r.mawb_number__c,
                                           HAWB_No__c, Invoice_Number__c, Shipper_Name_TMS__r.Name, Consignee_Address_Book__r.Name, Net_Weight__c, 
                                           Gr_Wt_and_UOM_By_default_its_KGS__c
                                            FROM shipment__c
                                            WHERE Id IN :shipmentIds];

        String xml = '<?xml version="1.0"?>';
        xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
        xml += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">';
    
        xml += '<Worksheet ss:Name="MAWB Report">';
        xml += '<Table>';
    
        xml += '<Row>';
        xml += '<Cell><Data ss:Type="String">S.No</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Shipper</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">DHL AWB</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Booking Dt</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">No of Pcs</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">CTY</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Ref.no / invoice no</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">MAWB No</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Mawb Dt </Data></Cell>';
        xml += '<Cell><Data ss:Type="String">AIRLINE</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Mawb Weight(Gross Wt)</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Consignee</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Re- Weigh (Vol (Kgs))</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Discrepanc Observed(( Y / N ) )</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Marking & Labeling (( Y/ N ))</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Piece ID(( Y/N )) </Data></Cell>';
        xml += '<Cell><Data ss:Type="String">SR Deposit(( 00:00 hrs ) 24hrs )</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">Time of Paperwork Handover to Airline (00:00:00)</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">EP Copy Handover to Shipper( Date ) </Data></Cell>';
        xml += '<Cell><Data ss:Type="String">SB NO </Data></Cell>';
        xml += '<Cell><Data ss:Type="String">SB DATE</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">CI</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">RW</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">PL</Data></Cell>';
        xml += '<Cell><Data ss:Type="String">DF</Data></Cell>';
        xml += '</Row>';
    
        Integer i = 1;
    
    
        for (shipment__c s : shipments) {
            xml += '<Row>';
    
            xml += '<Cell><Data ss:Type="Number">' + i + '</Data></Cell>'; //SR.NO
            xml += '<Cell><Data ss:Type="String">' + (s.Shipper_Name_TMS__r.Name != null ? s.Shipper_Name_TMS__r.Name : '') + '</Data></Cell>'; //Shipper
            xml += '<Cell><Data ss:Type="String">' + (s.MAWB__r.mawb_number__c != null ? s.MAWB__r.mawb_number__c : '') + '</Data></Cell>'; //DHL AWB
            xml += '<Cell><Data ss:Type="String">' + (s.Invoice_Number__c != null ? String.valueOf(s.Invoice_Number__c) : '') +'</Data></Cell>'; // booking date
            xml += '<Cell><Data ss:Type="Number">' + (s.Pkgs__c != null ? s.Pkgs__c : 0) + '</Data></Cell>'; // no of pieces
            xml += '<Cell><Data ss:Type="string">' + (s.Port_Code__r.Name != null ? s.Port_Code__r.Name : '') + '</Data></Cell>'; // cty
            xml += '<Cell><Data ss:Type="Number">' + (s.Invoice_Number__c != null ? String.valueOf(s.Invoice_Number__c) : '') + '</Data></Cell>'; //ref.inv no
            xml += '<Cell><Data ss:Type="String">' + (s.MAWB__r.mawb_number__c != null ? s.MAWB__r.mawb_number__c : '') + '</Data></Cell>'; //mawb no
            xml += '<Cell><Data ss:Type="String">' + (s.MAWB_Date__c != null ? String.valueOf(s.MAWB_Date__c) : '') +'</Data></Cell>'; // mawb date
          //  xml += '<Cell><Data ss:Type="String">' + (s.AirLine__r.name != null ? s.AirLine__r.name : '') + '</Data></Cell>'; //airlien
            xml += '<Cell><Data ss:Type="Number">' + (s.Gr_Wt_and_UOM_By_default_its_KGS__c != null ? s.Gr_Wt_and_UOM_By_default_its_KGS__c : 0) + '</Data></Cell>'; //Mawb Weight(Gross Wt)
            xml += '<Cell><Data ss:Type="String">' + (s.Consignee_Address_Book__r.Name != null ? s.Consignee_Address_Book__r.Name : '') + '</Data></Cell>'; //consignee
            xml += '<Cell><Data ss:Type="String">' + (s.Shipper_Name_TMS__r.Name != null ? s.Shipper_Name_TMS__r.Name : '') + '</Data></Cell>'; //Re- Weigh (Vol (Kgs))
            xml += '<Cell><Data ss:Type="String">' + 'Y' + '</Data></Cell>'; //Discrepanc Observed(( Y / N ) )
            xml += '<Cell><Data ss:Type="String">' + 'Y' + '</Data></Cell>'; //Marking & Labeling (( Y/ N ))
            xml += '<Cell><Data ss:Type="String">' + 'Y' + '</Data></Cell>'; //Piece ID(( Y/N ))
            xml += '<Cell><Data ss:Type="String">' + 'Y' + '</Data></Cell>'; //SR Deposit(( 00:00 hrs ) 24hrs )
            xml += '<Cell><Data ss:Type="String">' + ''+ '</Data></Cell>'; //Time of Paperwork Handover to Airline (00:00:00)
            xml += '<Cell><Data ss:Type="String">' + '' + '</Data></Cell>'; //EP Copy Handover to Shipper( Date )
            xml += '<Cell><Data ss:Type="String">' +'' + '</Data></Cell>'; //SB NO
            xml += '<Cell><Data ss:Type="String">' +''  + '</Data></Cell>';//SB DATE
            xml += '<Cell><Data ss:Type="String">' +'Y' + '</Data></Cell>'; //CI
            xml += '<Cell><Data ss:Type="String">' + 'Y' + '</Data></Cell>'; //RW
            xml += '<Cell><Data ss:Type="String">' + 'Y' + '</Data></Cell>';//PL
            xml += '<Cell><Data ss:Type="String">' + 'Y' + '</Data></Cell>'; //DF
            
            
            xml += '</Row>';
            i++;
        }
    
        xml += '</Table></Worksheet></Workbook>';
    
        return EncodingUtil.base64Encode(Blob.valueOf(xml));
    }
    
    /*
    @future(callout=true)
    Public static void sendEmailToShipper(List<id> shipmentIds){
        
         
        List<shipment__c> records = [SELECT Name,MAWB_No__c,Port_Code__r.Name,Shipper_Name_TMS__r.Name,Consignee_Address_Book__r.Name,Product__r.Name,
                                            Net_Weight__c
                                            FROM shipment__c  WHERE Id IN :shipmentIds];
        
         string Subject = 'HAWB & Insurance Certificate Copies of AVI IMPEX for the period 08/07/2025 -09/07/2025 HAWB NO attached are IPS/K003205'; 
         string body = 'Dear Sir, HAWB & Insurance Copies for the period'+' 08/07/2025-09/07/2025'+'are attached for you reference.'+ + '<br/><br/><br/>'; 
                body = body + 'Please Do Not Reply To This Mail'+'<br/><br/><br/><br/>';
                body = body + 'Please Track your shipment on below mentioned Links' +'<br/>';
                body = body + 'FedEx: '+'Link'+'<br/>'; 
                body = body + 'DHL: '+'Link'+'<br/>';
                body = body + 'UPS: '+'Link'+'<br/><br/><br/><br/>';
                body = body + 'Thanks & Regards.'+'<br/>';
                body = body + 'BVC Logistics Pvt Ltd.(BKC)'+'<br/>'; 
                body = body + 'Go Green Go Paperless.' +'<br/>';
                body = body + 'We at BVC Logistics have initiated our responsibility to save the world by saving the trees,'+'<br/>';
                body = body + 'Therefore BVC Logistics have stoppd sending hard copies to our customers.'+'<br/>'; 
                
                   
        List<String> toEmails = new List<String>{'govind.sangale@bvclogistics.com'};
        
        sendGridEmailMessage.sendGridEmailMessages(toEmails, subject, body);
        
    
    }
    */
   
}