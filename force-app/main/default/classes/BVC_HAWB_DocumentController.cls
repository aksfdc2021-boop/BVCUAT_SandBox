public class BVC_HAWB_DocumentController {

    public String printType {get; set;}
     public Id shipmentId {get; set;}
    public IEShip_Shipment__c Shipment {get; set;}
    
    public BVC_HAWB_DocumentController() {
    
        printType = ApexPages.currentPage().getParameters().get('type');
    
        if(String.isBlank(printType)){
            printType = 'N'; 
        }
        
        shipmentId = ApexPages.currentPage().getParameters().get('shipmentId');

        if(shipmentId != null){
            Shipment = [ SELECT Id, Name, Job_No__c, HAWB_No__c, Origin__c, BR__c, Job_Date__c, HAWB_Date__c, Remark__c,
                         MAWB_No__c, MAWB_Date__c, Port_Code__c, Port_Name__c, Product__c, Additional_Line_1__c, Additional_Line_2__c, 
                         Consignee_Name__c, H_I__c, Net_Weight__c, Weight_Unit__c, Vm_Wt__c, Gr_Wt_and_UOM_By_default_its_KGS__c, Pkgs__c, 
                         Tracking_No__c, Ins_Rate__c, Declared_Invoice_Value_FX5033__c, Shipper_GST_No__c, Order_Ref_No__c, Additional_Remark__c,
                         Shipper_Name__c, Address__c, Consignee_Address__c, Bank__c, Notify__c, Bill_To__c, Consignee_Address_Name__c, Service_Network__c, 
                         Through__c, Fright_Type__c, Contract_Type__c,Shipper_Name__r.name,Consignee_Name__r.name,Product__r.name,Port_Code__r.Name
                         FROM IEShip_Shipment__c
                         WHERE Id = :shipmentId
                         LIMIT 1];
        }
    }
 
    
    public PageReference redirectToPDF(){

        PageReference pdf = Page.BVC_HAWB_Document_VF;
    
        pdf.getParameters().put('id', ApexPages.currentPage().getParameters().get('id'));
        pdf.getParameters().put('type', printType);
    
        pdf.setRedirect(true);
        return pdf;
    }
}