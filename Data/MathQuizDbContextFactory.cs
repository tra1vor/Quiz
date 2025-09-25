using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace MathQuizApi.Data
{
    public class MathQuizDbContextFactory : IDesignTimeDbContextFactory<MathQuizDbContext>
    {
        public MathQuizDbContext CreateDbContext(string[] args)
        {
            var optionsBuilder = new DbContextOptionsBuilder<MathQuizDbContext>();
            
            optionsBuilder.UseSqlServer("Server=TRA1VOR;Database=MathQuizDb;Trusted_Connection=True;TrustServerCertificate=True;");
            return new MathQuizDbContext(optionsBuilder.Options);
        }
    }
}
