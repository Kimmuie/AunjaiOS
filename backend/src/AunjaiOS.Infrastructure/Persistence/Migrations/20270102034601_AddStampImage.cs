using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AunjaiOS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddStampImage : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "card_url",
                table: "business_profiles",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "stamp_url",
                table: "business_profiles",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "card_url",
                table: "business_profiles");

            migrationBuilder.DropColumn(
                name: "stamp_url",
                table: "business_profiles");
        }
    }
}
