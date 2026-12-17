({
    handleRecordUpdated : function(component, event, helper) {

        var eventParams = event.getParams();

        if (eventParams.changeType === "LOADED") {

            // ✅ Get full simple record
            var rec = component.get("v.simpleRecord");

            // ✅ Get specific fields
            var name = rec.Name;
            var mapLink = rec.Consignee_Maps_Link__c;

            console.log("Name:", name);
            console.log("Map Link:", mapLink);

            // 👉 Example: open URL
            if (mapLink) {
                window.location.href = mapLink;
            }
        }

        else if (eventParams.changeType === "ERROR") {
            console.error("Error loading record");
        }
    }
})